import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import light from "../../../../docs/branding/logo.png";
import dark from "../../../../docs/branding/logo-dark.png";
import { theme } from "./theme.js";

// Bundle both README images locally. The report cover is white in every theme.
@Component({
  selector: "av-logo",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<img [src]="source()" alt="ainalyxr" />`,
  styles: `
    :host { display: inline-block; vertical-align: middle; aspect-ratio: 389 / 130; max-width: 100%; }
    img { display: block; width: 100%; height: 100%; object-fit: contain; }
  `,
})
export class LogoComponent {
  readonly paper = input(false);
  readonly source = computed(() => !this.paper() && theme().resolved === "dunkel" ? dark : light);
}
