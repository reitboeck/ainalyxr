import { ChangeDetectionStrategy, Component, input } from "@angular/core";

export type IconName = "prompts" | "handbook" | "report" | "settings" | "about";

/**
 * The few icons of the top bar, drawn here as outlines in the text colour; no icon set is a
 * dependency. They are decoration: the button that holds one carries the name as its label and title.
 */
@Component({
  selector: "av-icon",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      @switch (name()) {
        @case ("prompts") {
          <path d="M4 5.5h16v10H9.5L5 19.5v-4H4z" />
          <path d="M8 9h8M8 12h5" />
        }
        @case ("handbook") {
          <path d="M3 5.5c3-1.2 6-1.2 9 .5v13c-3-1.7-6-1.7-9-.5z" />
          <path d="M21 5.5c-3-1.2-6-1.2-9 .5v13c3-1.7 6-1.7 9-.5z" />
        }
        @case ("report") {
          <path d="M6 3h8.5L19 7.5V21H6z" />
          <path d="M14 3v5h5M9 12h7M9 15.5h7M9 9h3" />
        }
        @case ("settings") {
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" />
          <circle cx="12" cy="12" r="6.3" />
        }
        @case ("about") {
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v6" />
          <circle cx="12" cy="7.6" r=".6" fill="currentColor" />
        }
      }
    </svg>
  `,
  styles: `
    :host { display: inline-flex; width: 20px; height: 20px; }
    svg { width: 100%; height: 100%; display: block; }
  `,
})
export class IconComponent {
  readonly name = input.required<IconName>();
}
