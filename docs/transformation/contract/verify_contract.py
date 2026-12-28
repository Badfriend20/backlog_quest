"""Design-only oracle: schema, selected semantic invariants, synthetic examples/counterexamples.
Does not read private backups, run the app, implement storage, commands, or ranking.
Run from anywhere with Python 3 and jsonschema (Draft 2020-12).
"""
from copy import deepcopy
from datetime import datetime
from pathlib import Path
import json
from jsonschema import Draft202012Validator, FormatChecker, ValidationError

ROOT = Path(__file__).parent
SCHEMA = json.loads((ROOT / "space-v6.schema.json").read_text())
Draft202012Validator.check_schema(SCHEMA)
VALIDATOR = Draft202012Validator(SCHEMA, format_checker=FormatChecker())


class IntegrityError(ValueError):
    pass


def require(ok, reason):
    if not ok:
        raise IntegrityError(reason)


def bounded(start, end, reason):
    require(not start or not end or start <= end, reason)


def check_space(doc):
    cat, settings = doc["catalogs"], doc["settings"]
    seen = {}

    def register(record, kind, owner=None):
        i = record["id"]
        require(i not in seen, "I01 duplicate identity")
        seen[i] = (kind, owner)

    def ref(i, kind, owner=None, historic=False):
        if i is None:
            return
        require(i in seen or historic, "I02 missing live reference")
        if i in seen:
            k, o = seen[i]
            require(k == kind and (owner is None or o == owner), "I03 wrong type/owner")

    register(doc["space"], "space")
    for key, kind in (("resources", "resource"), ("environments", "environment"),
                      ("platforms", "platform"), ("accessMethods", "method"), ("slots", "slot")):
        for item in cat[key]:
            register(item, kind)
    for record in doc["activities"]:
        register(record, "activity")
        for key, kind in (("parts", "part"), ("accesses", "access"), ("executions", "execution"),
                          ("sessions", "session"), ("goals", "goal"), ("customFields", "field")):
            for child in record.get(key, []):
                register(child, kind, record["id"])
    plan = settings.get("planning", {})
    appearance = settings.get("appearance", {})
    presets = settings.get("presets", {})
    for records, kind in ((plan.get("slotProfiles", []), "slotProfile"),
                          (appearance.get("savedThemes", []), "theme"),
                          (settings.get("savedViews", []), "view"),
                          (settings.get("periodGoals", []), "periodGoal"),
                          (presets.get("activities", []), "activityPreset"),
                          (presets.get("accesses", []), "accessPreset"),
                          (presets.get("agendas", []), "agendaPreset"),
                          (doc["events"], "event")):
        for item in records:
            register(item, kind)

    def context(c, owner, historic=False):
        for field, kind in (("resourceId", "resource"), ("environmentId", "environment"),
                            ("accessId", "access")):
            ref(c.get(field), kind, owner if kind == "access" else None, historic)

    def policy(p):
        matches = set()
        for rule in p.get("rules", []):
            m = rule["match"]
            key = json.dumps(m, sort_keys=True)
            require(key not in matches, "I04 duplicate rule match")
            matches.add(key)
            ref(m.get("resourceId"), "resource")
            ref(m.get("environmentId"), "environment")

    def access(a):
        ref(a.get("platformId"), "platform")
        ref(a.get("methodId"), "method")
        policy(a.get("compatibility", {}))

    def estimate(d):
        if d is not None:
            require(d["minMinutes"] <= d["maxMinutes"], "I05 invalid duration")

    def agenda(a, historic=False):
        for key, index in (("recurrences", "weekday"), ("exceptions", "on")):
            pairs = set()
            for row in a[key]:
                ref(row["slotId"], "slot", historic=historic)
                pair = (row[index], row["slotId"])
                require(pair not in pairs, "I06 duplicate slot/date")
                pairs.add(pair)
                estimate(row.get("estimate"))
        estimate(a.get("estimate"))

    def snapshot(s):
        labels = set()
        for row in s.get("slotNames", []):
            require(row["slotId"] not in labels, "I06 duplicate slot snapshot")
            labels.add(row["slotId"])
            ref(row["slotId"], "slot", historic=True)

    created, updated = doc["space"].get("createdAt"), doc["space"].get("updatedAt")
    require(not created or not updated or datetime.fromisoformat(created) <= datetime.fromisoformat(updated), "I07 metadata time")
    for resource in cat["resources"]:
        for i in resource.get("environmentIds", []):
            ref(i, "environment")
    for platform in cat["platforms"]:
        policy(platform.get("compatibility", {}))
    for slot in cat["slots"]:
        require("startsAt" not in slot or slot["startsAt"] != slot["endsAt"], "I05 empty time range")
    for profile in plan.get("slotProfiles", []):
        for i in profile["slotIds"]:
            ref(i, "slot")
    ref(plan.get("preferredSlotProfileId"), "slotProfile")
    ref(appearance.get("activeSavedThemeId"), "theme")
    periods = set()
    for goal in settings.get("periodGoals", []):
        key = goal["period"], goal["metric"]
        require(key not in periods, "I08 duplicate period metric")
        periods.add(key)
    for view in settings.get("savedViews", []):
        f = view["filters"]
        for key, kind in (("resourceId", "resource"), ("environmentId", "environment"),
                          ("platformId", "platform")):
            ref(f.get(key), kind)
        bounded(f.get("dateFrom"), f.get("dateTo"), "I07 inverted filter dates")
    for preset in presets.get("accesses", []):
        access(preset["access"])
    for preset in presets.get("activities", []):
        for i in preset.get("accessPresetIds", []):
            ref(i, "accessPreset")
    for preset in presets.get("agendas", []):
        agenda(preset["agenda"])
    edges = {}
    for item in doc["activities"]:
        aid = item["id"]
        edges[aid] = item.get("dependencyIds", [])
        for i in edges[aid]:
            ref(i, "activity")
            require(i != aid, "I09 self dependency")
        for x in item["accesses"]:
            access(x)
        for field in item.get("customFields", []):
            if field["type"] == "select":
                require(field["value"] in field["options"], "I10 invalid select value")
        for x in item["executions"]:
            closed = x["state"] == "closed"
            planned = x["state"] == "planned"
            if x["scope"]["kind"] == "part":
                ref(x["scope"]["partId"], "part", aid, historic=closed)
            context(x["context"], aid, historic=closed)
            if not planned:
                snapshot(x["snapshot"])
            if "agenda" in x:
                agenda(x["agenda"], historic=closed)
            bounded(x.get("startedOn"), x.get("contextSince"), "I07 context before start")
            bounded(x.get("startedOn"), x.get("closedOn"), "I07 close before start")
            bounded(x.get("contextSince"), x.get("closedOn"), "I07 close before context")
            last_known = x.get("startedOn")
            for segment in x["previousContexts"]:
                context(segment["context"], aid, historic=True)
                snapshot(segment["snapshot"])
                bounded(last_known, segment.get("startedOn"), "I07 segment chronology")
                bounded(last_known, segment.get("endedOn"), "I07 segment chronology")
                bounded(segment.get("startedOn"), segment.get("endedOn"), "I07 reverse segment")
                last_known = segment.get("endedOn") or segment.get("startedOn") or last_known
            bounded(last_known, x.get("contextSince"), "I07 last segment chronology")
            bounded(last_known, x.get("closedOn"), "I07 last segment after close")
        executions = {x["id"]: x for x in item["executions"]}
        for session in item["sessions"]:
            ref(session.get("executionId"), "execution", aid)
            if "executionId" in session:
                run = executions[session["executionId"]]
                require(run["state"] != "planned", "I11 actual session on unused plan")
                bounded(run.get("startedOn"), session.get("on"), "I07 session before execution")
                bounded(session.get("on"), run.get("closedOn"), "I07 session after execution")
            if "context" in session:
                context(session["context"], aid, historic=True)
                snapshot(session["snapshot"])
            require("on" in session or "minutes" in session or session.get("notes", "").strip(),
                    "I11 empty session fact")
    visiting, done = set(), set()

    def dfs(i):
        require(i not in visiting, "I09 dependency cycle")
        if i in done:
            return
        visiting.add(i)
        for to in edges[i]:
            dfs(to)
        visiting.remove(i)
        done.add(i)

    for i in edges:
        dfs(i)
    queued = set()
    for q in doc["planning"]["queue"]:
        aid = q["activityId"]
        ref(aid, "activity")
        require(aid not in queued, "I12 duplicate queue entry")
        queued.add(aid)
        context(q.get("assignment", {}).get("context", {}), aid)
        ref(q.get("preferredSlotId"), "slot")
    for event in doc["events"]:
        owner = event.get("activityId")
        ref(owner, "activity", historic=True)
        ref(event.get("executionId"), "execution", owner, historic=True)


def verify(doc):
    VALIDATOR.validate(doc)
    if doc["format"] == "backlog-quest-bundle":
        ids = set()
        for space in doc["spaces"]:
            i = space["space"]["id"]
            require(i not in ids, "I13 duplicate space")
            ids.add(i)
            check_space(space)
    else:
        check_space(doc)


def compatibility(doc, act, context):
    """Small specification oracle for completed context axes; not runtime/elegibility."""
    cat = doc["catalogs"]
    resource = context.get("resourceId")
    environment = context.get("environmentId")
    aid = context.get("accessId")
    access = next((x for x in act["accesses"] if x["id"] == aid), None)
    if aid is not None and not access:
        return "deny"
    if access and (access.get("retired") or access["availability"] != "available"):
        return "deny" if access.get("retired") or access["availability"] in ("wanted", "unavailable") else "unknown"
    if access:
        platform = next((p for p in cat["platforms"] if p["id"] == access.get("platformId")), None)
        method = next((m for m in cat["accessMethods"] if m["id"] == access.get("methodId")), None)
        if (platform and platform.get("retired")) or (method and method.get("retired")):
            return "deny"
    else:
        platform = None
    if not access and not context:
        return "notApplicable"
    if resource is not None:
        r = next((x for x in cat["resources"] if x["id"] == resource), None)
        if r is None or r.get("retired"):
            return "deny"
        if "environmentIds" not in r or "environmentId" not in context:
            return "unknown"
        if environment not in (r["environmentIds"] or [None]):
            return "deny"
    if environment is not None:
        e = next((x for x in cat["environments"] if x["id"] == environment), None)
        if e is None or e.get("retired"):
            return "deny"
    if not access:
        return "notApplicable" if "resourceId" in context and "environmentId" in context else "unknown"
    if "resourceId" not in context or "environmentId" not in context:
        return "unknown"

    def resolve(policy):
        matching = [x for x in policy.get("rules", []) if all(context.get(k) == v for k, v in x["match"].items())]
        if matching:
            maximum = max(len(x["match"]) for x in matching)
            return "deny" if any(x["effect"] == "deny" and len(x["match"]) == maximum for x in matching) else "allow"
        return policy.get("default", "inherit")

    if resource is None and environment is None and "compatibility" not in access and "compatibility" not in (platform or {}):
        return "notApplicable"
    result = resolve(access.get("compatibility", {}))
    if result != "inherit":
        return result
    final = resolve((platform or {}).get("compatibility", {}))
    return "unknown" if final == "inherit" else final


def main():
    docs = {f.stem: json.loads(f.read_text()) for f in sorted((ROOT / "examples").glob("*.json"))}
    for name, doc in docs.items():
        verify(doc)
        require(json.loads(json.dumps(doc, ensure_ascii=False)) == doc, "JSON round-trip")
        print("VALID", name)
    g = docs["02-gaming"]
    p = g["activities"][0]
    data = p["accesses"][0]
    # Specific access override, same-specificity deny, hardware constraint, default inheritance.
    tests = [
        (g,p,{"accessId":"a-steam","resourceId":"r-a","environmentId":"env-win"},"allow"),
        (g,p,{"accessId":"a-steam","resourceId":"r-a","environmentId":"env-baz"},"deny"),
        (g,p,{"accessId":"a-steam","resourceId":"r-b","environmentId":"env-baz"},"allow"),
        (g,p,{"accessId":"a-app","resourceId":"r-b","environmentId":"env-baz"},"deny"),
        (g,p,{"accessId":"a-app","resourceId":"r-b","environmentId":"env-win"},"allow"),
        (g,p,{"accessId":"a-steam","resourceId":"r-console","environmentId":"env-win"},"deny"),
        (g,p,{"accessId":"a-steam","resourceId":"r-unknown","environmentId":"env-win"},"unknown"),
        (g,p,{"accessId":"a-steam","resourceId":"r-b"},"unknown"),
        (g,g["activities"][2],{"accessId":"a-cave-n","resourceId":"r-console","environmentId":None},"allow"),
        (g,g["activities"][0],{},"notApplicable"), # policy is only about context, not eligibility
        (docs["03-reading"],docs["03-reading"]["activities"][0],{"accessId":"a-paper","resourceId":None,"environmentId":None},"allow"),
        (docs["09-retire-transfer"],docs["09-retire-transfer"]["activities"][0],{"accessId":"a-license","resourceId":"r-a-win","environmentId":"env-win"},"deny"),
        (docs["06-custom"],docs["06-custom"]["activities"][0],{"resourceId":None,"environmentId":"env-browser"},"notApplicable"),
    ]
    tie = deepcopy(g)
    tie["activities"][0]["accesses"][0]["compatibility"]["rules"].append({"match":{"resourceId":"r-a"},"effect":"allow"})
    verify(tie)
    tests.append((tie,tie["activities"][0],{"accessId":"a-steam","resourceId":"r-a","environmentId":"env-baz"},"deny"))
    simple = deepcopy(docs["03-reading"])
    simple["catalogs"]["platforms"][0].pop("compatibility")
    verify(simple)
    tests.append((simple,simple["activities"][0],{"accessId":"a-paper","resourceId":None,"environmentId":None},"notApplicable"))
    for doc, act, c, expected in tests:
        require(compatibility(doc,act,c)==expected, "compatibility result " + expected)
    before, after, transfer = (docs[n] for n in ("07-merge-before","08-merge-after","09-retire-transfer"))
    x = before["activities"][0]["executions"][0]
    y = after["activities"][0]["executions"][0]
    z = transfer["activities"][0]["executions"][0]
    require(x["snapshot"] == y["snapshot"] == z["snapshot"] and x["result"]==y["result"]==z["result"],"history preservation")
    require(y == z and x["id"]==y["id"] and x["context"]["environmentId"]==y["context"]["environmentId"],"retirement preserves execution; merge preserves env")
    require(len(before["catalogs"]["resources"]) - 1 == len(after["catalogs"]["resources"]), "merge physical identity")
    require(len(before["activities"][0]["accesses"])==len(after["activities"][0]["accesses"]), "merge does not duplicate a license")
    require(after["planning"]["queue"][0]["assignment"] != transfer["planning"]["queue"][0]["assignment"], "future transfer only")
    require(sum(x["result"]["credit"]=="activity" for x in p["executions"] if x["state"]=="closed") + p["historicalFacts"]["untrackedCompletions"]==3, "historical aggregate accounting")

    def mutate(name, change, doc=g):
        d=deepcopy(doc)
        change(d)
        try:
            verify(d)
        except (ValidationError, IntegrityError):
            print("REJECT",name)
            return
        raise AssertionError("Invalid example accepted: "+name)

    bad = [
        ("old schema",lambda d:d.update(schemaVersion=5)),
        ("legacy projection",lambda d:d.update(missions=[])),
        ("empty title",lambda d:d["activities"][0].update(title=" ")),
        ("ID collision different type",lambda d:d["catalogs"]["resources"][0].update(id="env-win")),
        ("environment missing",lambda d:d["catalogs"]["resources"][0].update(environmentIds=["missing"])),
        ("other activity access",lambda d:d["activities"][0]["executions"][1]["context"].update(accessId="a-orbit-steam")),
        ("other activity/missing live part",lambda d:d["activities"][0]["executions"][1]["scope"].update(partId="missing")),
        ("queue dangling",lambda d:d["planning"]["queue"][0].update(activityId="missing")),
        ("queue duplicate",lambda d:d["planning"]["queue"].append(deepcopy(d["planning"]["queue"][0]))),
        ("fixed without ID",lambda d:d["planning"]["queue"][1].update(assignment={"mode":"fixed","context":{"resourceId":None}})),
        ("rule duplicated",lambda d:d["catalogs"]["platforms"][0]["compatibility"]["rules"].append(deepcopy(d["catalogs"]["platforms"][0]["compatibility"]["rules"][0]))),
        ("missing policy reference",lambda d:d["catalogs"]["platforms"][0]["compatibility"]["rules"].append({"match":{"resourceId":"absent"},"effect":"allow"})),
        ("self dependency",lambda d:d["activities"][0].update(dependencyIds=["a-nebula"])),
        ("dependency cycle",lambda d:d["activities"][0].update(dependencyIds=["a-orbit"])),
        ("planned usage snapshot",lambda d:d["activities"][2]["executions"][0].update(snapshot={"activityTitle":"Caverna"})),
        ("closed no result",lambda d:d["activities"][0]["executions"][0].pop("result")),
        ("abandoned credit",lambda d:d["activities"][0]["executions"][0]["result"].update(outcome="abandoned")),
        ("activity with part credit",lambda d:d["activities"][0]["executions"][0].update(scope={"kind":"activity"},result={"outcome":"finished","credit":"part"})),
        ("close date reversed",lambda d:d["activities"][0]["executions"][0].update(startedOn="2026-12-09",closedOn="2026-12-01")),
        ("invalid calendar date",lambda d:d["activities"][0]["executions"][0].update(closedOn="2026-02-30")),
        ("duplicate exception",lambda d:d["activities"][0]["executions"][1]["agenda"]["exceptions"].append(deepcopy(d["activities"][0]["executions"][1]["agenda"]["exceptions"][0]))),
        ("estimate reversed",lambda d:d["activities"][0]["executions"][1]["agenda"].update(estimate={"minMinutes":60,"maxMinutes":20})),
        ("session wrong execution owner",lambda d:d["activities"][0]["sessions"][0].update(executionId="x-plan")),
        ("session on unused plan",lambda d:d["activities"][2].update(sessions=[{"id":"s-plan-fake","executionId":"x-plan","on":"2026-12-20"}])),
        ("session before execution",lambda d:d["activities"][0]["sessions"][0].update(on="2026-12-01")),
        ("session fake blank",lambda d:d["activities"][0]["sessions"][1].update(notes="")),
        ("historic context points to wrong type",lambda d:d["activities"][0]["executions"][0]["context"].update(resourceId="p-steam")),
        ("snapshot lost",lambda d:d["activities"][0]["executions"][1].pop("snapshot")),
        ("filters dangling",lambda d:d["settings"].update(savedViews=[{"id":"new-view","name":"Filtro","area":"queue","filters":{"resourceId":"missing"}}])),
    ]
    for name, change in bad:
        mutate(name,change)
    mutate("select outside choices",lambda d:d["activities"][0]["customFields"][0].update(value="1:6"),docs["05-projects"])
    mutate("duplicate space in bundle",lambda d:d["spaces"].append(deepcopy(d["spaces"][0])),docs["10-bundle"])
    print(f"PASS {len(docs)} valid JSON, {len(bad)+2} rejected counterexamples, {len(tests)} compatibility cases, 6 merge/transfer/accounting checks")


if __name__ == "__main__":
    main()
