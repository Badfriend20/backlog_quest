import { useState } from "react";
import { useLibraryLayout } from "../../games";

export function useLibraryPresentation(detailOpen: boolean) {
  const [libraryLayout, onLibraryLayoutChange] = useLibraryLayout();
  const [librarySelectionRequest, setLibrarySelectionRequest] = useState(0);
  return {
    toolbar: {
      libraryLayout,
      onLibraryLayoutChange,
      onStartLibrarySelection: detailOpen
        ? undefined
        : () => setLibrarySelectionRequest(value => value + 1),
    },
    view: { libraryLayout, librarySelectionRequest },
  };
}
