import { pointName } from "./names.js";
import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import type { Classification } from "./api.js";
import { followOf } from "./classification.js";
import { T } from "./i18n/index.js";
import { WhenComponent } from "./when.component.js";

/**
 * What follows from the classification as it stands: which check points apply and which are
 * mandatory. It counts along while answers change, and says whether the figures are laid
 * down or provisional. The points themselves are not built yet; this window only names them.
 */
@Component({
  selector: "av-follow",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [WhenComponent],
  styles: `
    :host { display: block; padding: 10px 12px 30px; font-size: 13px; }
    .big { font-size: 22px; font-weight: 700; line-height: 1.2; }
    p { margin: 6px 0 0; }
    .soft { color: var(--soft); } .small { font-size: 12.5px; }
    .warn { background: var(--look); border-left: 3px solid var(--look-rule); border-radius: 0 8px 8px 0; padding: 5px 10px; }
    h4 { margin: 14px 0 4px; font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: var(--soft); }
    .pt { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0 8px; font-size: 12.5px; padding: 2px 0; }
    .pt span { overflow-wrap: anywhere; }
    .pt.off { color: var(--soft); }
    .pt.env b, .by { color: var(--env-edge); }
  `,
  template: `
    @let f = follow();
    @let x = t.shell.follow;
    <div class="big">{{ x.of(f.applies, f.total) }}</div>
    <div>{{ x.apply }}<b>{{ x.must(f.must.length + f.envMust.length) }}</b>.</div>
    <p class="soft small">{{ f.sources }} {{ f.basis }}</p>
    @if (f.high) { <p class="warn small">{{ x.high }}</p> }
    <h4>{{ x.mustHead(f.must.length + f.envMust.length) }}</h4>
    @for (p of f.must; track p.id) { <div class="pt"><span><b>{{ pointName(p.id) }}</b> · {{ p.text }}@if (p.why) { <span [class]="p.why.toLowerCase().includes(x.envMark) ? 'by' : 'soft'"> · {{ p.why }}</span> }</span></div> }
    @empty { <span class="soft small">{{ x.none }}</span> }
    @if (f.environment) {
      <h4>{{ x.fromEnvironment(f.envMust.length) }}</h4>
      @for (p of f.envMust; track p.id) { <div class="pt env"><span><b>{{ pointName(p.id) }}</b> · {{ p.text }}</span></div> }
      @empty { <span class="soft small">{{ x.none }}</span> }
    }
    @if (view().environment?.picture; as pic) {
      <h4>{{ x.position }}</h4>
      @if (pic.summary; as sum) {
        <div class="small">{{ x.standsOn(nodeName(pic.position!.node)) }}</div>
        <p class="small">{{ x.leaving(sum.leaving.length, sum.leaving.length === 0 ? x.none : sum.leaving.join("; ")) }}</p>
        <p class="small">{{ sum.reach }}</p>
        <p class="small">{{ sum.out }}</p>
        <p class="soft small">{{ x.noAi }}</p>
      } @else {
        <div class="soft small">{{ pic.nodes.length === 0 ? x.noNodes : x.notPlaced }}</div>
      }
    }
    <p class="soft small">{{ t.review.ruleText }}@if (f.environment) { {{ x.mayIn(f.environment) }} }</p>
    <h4>{{ x.info(f.info.length) }}</h4>
    @for (p of f.info; track p.id) { <div class="pt" [class.env]="p.source === 'zielumgebung'"><span><b>{{ pointName(p.id) }}</b> · {{ p.text }}</span></div> }
    @empty { <span class="soft small">{{ x.none }}</span> }
    <h4>{{ x.off(f.off.length) }}</h4>
    @for (p of f.off; track p.id) { <div class="pt off"><span><b>{{ pointName(p.id) }}</b> · {{ p.text }}<av-when [text]="x.when(p.when)" [hint]="p.whenHint" /></span></div> }
    @empty { <span class="soft small">{{ x.none }}</span> }
    <p class="soft small">{{ x.later }}</p>
  `,
})
export class FollowComponent {
  readonly pointName = pointName;
  readonly t = T();
  readonly view = input.required<Classification>();
  readonly follow = computed(() => followOf(this.view()));
  nodeName(id: string): string {
    return this.view().environment?.picture?.nodes.find((n) => n.id === id)?.name ?? id;
  }
}
