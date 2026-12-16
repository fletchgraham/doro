import { tagColor, tagColorStyle, tagId } from "../lib/tags";
import { useTagColorChoices } from "../hooks/useTagColors";

// A #tag or @tag drawn as a pill in its color: the one picked in the Tag
// colors modal, or else the automatic one for its name.
function TagPill({ text }: { text: string }) {
  const choices = useTagColorChoices();
  return (
    <span
      className="tag-pill"
      style={tagColorStyle(tagColor(tagId(text), choices))}
      data-testid="tag"
    >
      <span className="tag-pill-sigil">{text[0]}</span>
      {text.slice(1)}
    </span>
  );
}

export default TagPill;
