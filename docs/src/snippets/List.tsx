import { draggable } from "@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter";
import { reorder } from "@atlaskit/pragmatic-drag-and-drop/utils/reorder";
import { sortableForElements } from "pragmatic-drag-and-drop-sortable/element";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";

const ListItem = ({ children }: { children: ReactNode }) => {
  const itemRef = useRef<HTMLLIElement>(null);
  useEffect(() => draggable({ element: itemRef.current! }), []);
  return <li ref={itemRef}>{children}</li>;
};

export const List = () => {
  const [items, setItems] = useState(["Apple", "Banana", "Cherry"]);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(
    () =>
      sortableForElements({
        element: listRef.current!,
        onReorder: ({ startIndex, finishIndex }) => {
          // The new order has to be in the DOM before the next paint
          flushSync(() => setItems((list) => reorder({ list, startIndex, finishIndex })));
        },
      }),
    [],
  );

  return (
    <ul ref={listRef}>
      {items.map((item) => (
        <ListItem key={item}>{item}</ListItem>
      ))}
    </ul>
  );
};
