import { draggable } from "@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter";
import { itemData } from "@examples/shared/item-data";
import { useEffect, useLayoutEffect, useRef, type HTMLAttributes, type Ref } from "react";

type SortableItemProps = HTMLAttributes<HTMLElement> & {
  tag?: "li" | "tr";
  data?: Record<string, unknown>;
  isLocked?: boolean;
  /** Whether the item contains a `<DragHandle>` */
  hasHandle?: boolean;
  [attribute: `data-${string}`]: string | number | undefined;
};

export const SortableItem = ({
  tag: Tag = "li",
  data,
  isLocked = false,
  hasHandle = false,
  ...props
}: SortableItemProps) => {
  const itemRef = useRef<HTMLElement>(null);
  const latestData = useRef(data);
  useLayoutEffect(() => {
    latestData.current = data;
  });

  useEffect(() => {
    const element = itemRef.current!;
    const getInitialData = () => ({ ...latestData.current });
    itemData.set(element, getInitialData);
    return draggable({
      element,
      dragHandle: element.querySelector("[data-handle]") ?? undefined,
      canDrag: () => !isLocked,
      getInitialData,
    });
  }, [isLocked]);

  return (
    <Tag ref={itemRef as Ref<never>} tabIndex={hasHandle || isLocked ? undefined : 0} {...props} />
  );
};
