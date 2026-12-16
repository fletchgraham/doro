import { createContext, useContext, useState } from "react";
import {
  TAG_COLORS_KEY,
  parseTagColors,
  setTagColorChoice,
  type TagColorChoices,
} from "../lib/tags";
import usePersistedState from "./usePersistedState";

// The colors picked for tags in the Tag colors modal. Tags without a
// pick keep their automatic color, so only the picks are stored.
const useTagColors = () => {
  const [choices, setChoices] = useState<TagColorChoices>(() =>
    parseTagColors(localStorage.getItem(TAG_COLORS_KEY))
  );

  usePersistedState(TAG_COLORS_KEY, choices);

  return {
    choices,
    // null hands the tag back to its automatic color
    setColor: (id: string, colorId: string | null) =>
      setChoices((c) => setTagColorChoice(c, id, colorId)),
    resetAll: () => setChoices({}),
  };
};

export type TagColorManager = ReturnType<typeof useTagColors>;

// Pills are rendered deep in every task list, so the picks travel by
// context; outside a provider every tag just shows its automatic color.
export const TagColorsContext = createContext<TagColorChoices>({});

export const useTagColorChoices = (): TagColorChoices =>
  useContext(TagColorsContext);

export default useTagColors;
