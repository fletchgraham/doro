import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  TAG_COLORS,
  tagColor,
  tagColorStyle,
  type TagUsage,
} from "@/lib/tags";
import type { TagColorManager } from "../hooks/useTagColors";
import TagPill from "./TagPill";

interface TagColorsModalProps {
  isOpen: boolean;
  onClose: () => void;
  // Every tag in use, in the order to list them
  tags: TagUsage[];
  manager: TagColorManager;
}

// Every tag used anywhere in the app, each with the palette to pick its
// color from. A pick applies at once, wherever the tag shows.
function TagColorsModal({ isOpen, onClose, tags, manager }: TagColorsModalProps) {
  const { choices, setColor, resetAll } = manager;
  const hasChoices = Object.keys(choices).length > 0;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl" data-testid="tag-colors-modal">
        <DialogHeader>
          <DialogTitle>Tag colors</DialogTitle>
          <DialogDescription>
            Every #tag and @tag in your tasks, projects and templates. Pick
            a color and the tag changes everywhere it appears.
          </DialogDescription>
        </DialogHeader>
        {tags.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4">
            No tags yet. Put a #tag in a task's name, like "Correr 5k
            #salud", and it shows up here.
          </p>
        ) : (
          <ul className="divide-y -my-1">
            {tags.map((tag) => {
              const current = tagColor(tag.id, choices);
              return (
                <li
                  key={tag.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5"
                  data-testid="tag-color-row"
                  data-tag={tag.id}
                >
                  <div className="flex items-baseline gap-2 min-w-0 flex-1">
                    <span className="truncate">
                      <TagPill text={tag.text} />
                    </span>
                    <span
                      className="text-xs text-muted-foreground shrink-0 tabular-nums"
                      title={`Used in ${tag.count} place${tag.count === 1 ? "" : "s"}`}
                    >
                      {tag.count}
                    </span>
                  </div>
                  <div
                    className="grid grid-cols-6 gap-2 sm:flex sm:gap-1"
                    role="radiogroup"
                    aria-label={`Color for ${tag.text}`}
                  >
                    {TAG_COLORS.map((color) => {
                      const selected = color.id === current.id;
                      return (
                        <button
                          key={color.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          aria-label={color.label}
                          title={color.label}
                          onClick={() => setColor(tag.id, color.id)}
                          style={tagColorStyle(color)}
                          className={cn(
                            "tag-swatch size-6 sm:size-5 rounded-full outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                            selected &&
                              "ring-2 ring-foreground ring-offset-2 ring-offset-background"
                          )}
                        />
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <DialogFooter className="sm:justify-between">
          <Button variant="ghost" onClick={resetAll} disabled={!hasChoices}>
            Reset to automatic
          </Button>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default TagColorsModal;
