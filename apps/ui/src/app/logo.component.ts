import { ChangeDetectionStrategy, Component } from "@angular/core";

// Decision 117. Inline the icon so the printed cover needs no image request.
@Component({
  selector: "av-logo",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 112 112" role="img" aria-label="ainalyxr" focusable="false">
      <rect x="11" y="11" width="90" height="90" rx="20" fill="#F7FAF6" stroke="#CDDDD9" stroke-width="1.25"/>
      <g transform="translate(22.12 22.12) scale(.77)">
      <g transform="translate(-12.285 -17.846)" fill="#17383B">
        <path transform="translate(22.755 88) scale(0.083 -0.083)" d="M536 111 496 -16Q442 -12 408.0 4.5Q374 21 352 58Q300 -20 191 -20Q112 -20 63.5 27.5Q15 75 15 150Q15 239 81.0 286.0Q147 333 273 333H311V346Q311 386 295.0 400.0Q279 414 234 414Q210 414 172.5 406.5Q135 399 96 386L53 512Q102 532 159.5 543.0Q217 554 264 554Q390 554 447.0 505.5Q504 457 504 357V173Q504 145 511.0 131.5Q518 118 536 111ZM311 151V230H290Q248 230 228.0 215.0Q208 200 208 169Q208 146 220.0 132.5Q232 119 252 119Q270 119 285.5 128.0Q301 137 311 151Z"/>
        <path transform="translate(67.653 88) scale(0.083 -0.083)" d="M240 534V0H42V534ZM252 723Q252 678 220.5 647.5Q189 617 141 617Q93 617 61.5 647.5Q30 678 30 723Q30 768 61.5 798.5Q93 829 141 829Q189 829 220.5 798.5Q252 768 252 723Z"/>
        <rect x="24" y="99.7" width="64.569" height="4.8" rx="1" fill="#167F74"/>
      </g>
      </g>
    </svg>
  `,
  styles: `
    :host { display: inline-flex; height: 1em; }
    svg { display: block; height: 100%; width: auto; }
  `,
})
export class LogoComponent {}
