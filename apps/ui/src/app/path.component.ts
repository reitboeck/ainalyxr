import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { pathPieces } from "./classification.js";

/**
 * A path that may wrap after each of its slashes (<wbr>), as on the frame page (decision 28,
 * addendum 3). Nothing is shortened, and a copied path holds no invisible characters. The box
 * around it is the global class `place`: a long one takes its own line, and only a single piece
 * wider than the line breaks inside.
 */
@Component({
  selector: "av-path",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@for (piece of pieces(); track $index) {@if (!$first) {<wbr>}{{ piece }}}`,
})
export class PathComponent {
  readonly path = input.required<string>();
  readonly pieces = computed(() => pathPieces(this.path()));
}
