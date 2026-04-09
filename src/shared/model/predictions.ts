import { createStore, createEvent } from "effector";

export const predictionsVisited = createEvent();
export const predictionsVisitLoaded = createEvent<boolean>();

export const $showPredictionsHighlight = createStore<boolean>(true);

$showPredictionsHighlight.on(predictionsVisited, () => false);

$showPredictionsHighlight.on(
  predictionsVisitLoaded,
  (_, showHighlight) => showHighlight,
);

if (typeof window !== "undefined") {

  const hasVisited = localStorage.getItem("tcf_predictions_visited");
  if (hasVisited === "true") {
    predictionsVisitLoaded(false);
  }

  predictionsVisited.watch(() => {
    localStorage.setItem("tcf_predictions_visited", "true");
  });
}
