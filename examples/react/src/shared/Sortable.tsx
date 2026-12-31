import { autoScrollForElements } from "@atlaskit/pragmatic-drag-and-drop-auto-scroll/element";
import { combine } from "@atlaskit/pragmatic-drag-and-drop/utils/combine";
import { itemData } from "@examples/shared/item-data";
import { sortableForElements, type SortableArgs } from "pragmatic-drag-and-drop-sortable/element";
import { sortableKeyboardForElements } from "pragmatic-drag-and-drop-sortable/keyboard";
import { useEffect, useRef, type HTMLAttributes, type Ref } from "react";
import { flushSync } from "react-dom";

type SortableProps = HTMLAttributes<HTMLElement> & {
  tag?: "ul" | "tbody";
  isScrollable?: boolean;
  /** Everything but the `element` of `sortableForElements()` */
  args: Omit<SortableArgs, "element">;
};

export const Sortable = ({
  tag: Tag = "ul",
  isScrollable = false,
  args,
  ...props
}: SortableProps) => {
  const listRef = useRef<HTMLElement>(null);

  // Registers again after every render, so that `args` can use the latest state.
  // That is fine during a drag, because the element stays the same.
  useEffect(() => {
    const element = listRef.current!;
    return combine(
      sortableForElements({
        element,
        ...args,
        // The new order has to be in the DOM before the next paint
        onReorder: (payload) => flushSync(() => args.onReorder?.(payload)),
        onInsert: (payload) => flushSync(() => args.onInsert?.(payload)),
        onSettle: (payload) => flushSync(() => args.onSettle?.(payload)),
      }),
      sortableKeyboardForElements({
        element,
        canLift: ({ element: item, target }) => {
          const handle = item.querySelector("[data-handle]");
          return target === (handle ?? item);
        },
        getInitialData: ({ element: item }) => itemData.get(item)?.() ?? {},
      }),
    );
  });

  useEffect(
    () => (isScrollable ? autoScrollForElements({ element: listRef.current! }) : undefined),
    [isScrollable],
  );

  return <Tag ref={listRef as Ref<never>} {...props} />;
};
