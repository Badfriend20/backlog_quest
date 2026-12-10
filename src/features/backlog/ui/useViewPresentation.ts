import { useState } from "react";
import { localDateKey } from "../../../shared/kernel/rotationPreferences";
import { useLibraryLayout } from "../../games";

export function useViewPresentation(detailOpen: boolean) {
  const [libraryLayout, onLibraryLayoutChange] = useLibraryLayout();
  const [librarySelectionRequest, setLibrarySelectionRequest] = useState(0);
  const [planDate, onPlanDateChange] = useState(localDateKey);
  return {
    toolbar: {
      libraryLayout,
      onLibraryLayoutChange,
      onStartLibrarySelection: detailOpen
        ? undefined
        : () => setLibrarySelectionRequest(value => value + 1),
      onPlanToday: () => onPlanDateChange(localDateKey()),
    },
    view: { libraryLayout, librarySelectionRequest, planDate, onPlanDateChange },
  };
}
