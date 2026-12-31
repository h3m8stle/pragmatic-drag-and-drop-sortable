import { autoScrollForElements } from "@atlaskit/pragmatic-drag-and-drop-auto-scroll/element";
import { combine } from "@atlaskit/pragmatic-drag-and-drop/utils/combine";
import { reorder } from "@atlaskit/pragmatic-drag-and-drop/utils/reorder";
import { getRows, reports as initialReports, ROW } from "@examples/shared/data/reports";
import { useEffect, useRef, useState } from "react";
import { DragHandle } from "../shared/DragHandle";
import { MoveMenu } from "../shared/MoveMenu";
import { Sortable } from "../shared/Sortable";
import { SortableItem } from "../shared/SortableItem";

export const ReportsExample = () => {
  const [reports, setReports] = useState(initialReports);
  const [scrollTop, setScrollTop] = useState(0);
  const [height, setHeight] = useState(600);
  // The dragged report has to stay rendered. It does no harm to keep it afterwards.
  const [keptId, setKeptId] = useState<number | null>(null);
  const viewportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = viewportRef.current!;
    const observer = new ResizeObserver(([entry]) => setHeight(entry.contentRect.height));
    observer.observe(element);
    return combine(autoScrollForElements({ element }), () => observer.disconnect());
  }, []);

  return (
    <main className="page-narrow reports-page">
      <h1>Repairs to do</h1>
      <p className="page-hint">
        {reports.length.toLocaleString("en")} reports, the most urgent first. Only the visible ones
        are in the page.
      </p>
      <div
        ref={viewportRef}
        className="reports-viewport"
        onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
      >
        <Sortable
          className="reports"
          style={{ height: reports.length * ROW }}
          args={{
            virtual: {
              getCount: () => reports.length,
              getRect: (index) => ({
                x: 0,
                y: index * ROW,
                width: viewportRef.current!.clientWidth,
                height: ROW - 1,
              }),
              getIndex: (element) => Number(element.dataset.index),
            },
            onSort: ({ startIndex }) => setKeptId(reports[startIndex].id),
            onReorder: ({ startIndex, finishIndex }) =>
              setReports(reorder({ list: reports, startIndex, finishIndex })),
          }}
        >
          {getRows(reports, { scrollTop, height, keptId }).map(({ id, index, problem, place }) => (
            <SortableItem
              key={id}
              className="reports-report"
              aria-label={`${problem}, ${place}`}
              data-index={index}
              style={{ top: index * ROW }}
              hasHandle
            >
              <DragHandle label={`report ${id}`} />
              <span className="reports-problem">{problem}</span>
              <span className="reports-place">{place}</span>
              <span className="reports-id">{id}</span>
              <MoveMenu label={`report ${id}`} index={index} count={reports.length} />
            </SortableItem>
          ))}
        </Sortable>
      </div>
    </main>
  );
};
