import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import type { AgentInfo, Choice, Summary } from "./api.js";
import { ChoiceComponent } from "./choice.component.js";
import { providerNames, signInText } from "./choice.js";
import { T } from "./i18n/index.js";
import { QuotaComponent } from "./quota.component.js";
import { agentsOf, otherAgents, PROVIDERS } from "./agent-groups.js";

/**
 * Which agents were found on this machine, and the project's default for calls. Each provider
 * has a framed section of its own: the installation ainalyxr calls, further ones it found and
 * does not call, and the allowance; agents ainalyxr cannot call stand apart at the end.
 */
@Component({
  selector: "av-agents",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ChoiceComponent, QuotaComponent],
  template: `
    @if (summary(); as s) {
      <section class="card">
        <h2>{{ t.agents.defaultTitle }}</h2>
        <av-choice [choice]="s.choice" [models]="s.models" (changed)="chosen.emit($event)" />
        <p class="soft small">{{ t.agents.defaultNote }}</p>
      </section>
    }
    <div class="head">
      <h2>{{ t.agents.title }}</h2>
      @if (searching()) { <span class="soft small">{{ t.agents.searching }}</span> <button (click)="stop.emit()">{{ t.agents.stopSearch }}</button> }
      @else { <button (click)="again.emit()">{{ t.agents.searchAgain }}</button> }
    </div>
    @if (agents() === null && !searching()) { <p class="soft">{{ t.agents.notKnown }}</p> }
    @let list = agents() ?? [];
    @if (agents() !== null && !hasUsed(list)) { <p class="warn">{{ t.agents.noneUsed }}</p> }
    <div class="cards">
      @for (p of providers; track p) {
        @let found = of(list, p);
        @let main = found.used;
        @if (p !== "lmstudio" || main || found.further.length > 0) {
          <section class="card" [class.idle]="!main">
            <header>
              <h3>{{ names[p] }}</h3>
              <span class="badge" [class.ok]="!!main">{{ main ? t.agents.badgeUsed : agents() === null ? t.agents.badgeUnknown : found.further.length ? t.agents.badgeUnused : t.agents.badgeNotFound }}</span>
            </header>
            @if (main) {
              <dl>
                <dt>{{ t.agents.columns.version }}</dt><dd>{{ main.version ?? "–" }}</dd>
                <dt>{{ t.agents.columns.signIn }}</dt><dd>{{ signIn(main) }}
                  @if (main.signIn?.signedIn === false && main.signInHint) { <span class="mono block">{{ t.agents.inTerminal(main.signInHint) }}</span> }</dd>
                <dt>{{ t.agents.columns.state }}</dt><dd>{{ main.note }}</dd>
                <dt>{{ t.agents.columns.place }}</dt><dd class="mono">{{ main.path }}</dd>
              </dl>
            }
            @if (found.further.length > 0) {
              <div class="further">
                <p class="small">{{ t.agents.alsoFound(found.further.length) }}</p>
                <ul>@for (a of found.further; track a.path) {
                  <li><span class="mono">{{ a.path }}</span> <span class="small">{{ a.note }}</span></li>
                }</ul>
                @if (main) { <p class="soft small">{{ t.agents.alsoFoundNote(names[p]) }}</p> }
              </div>
            }
            @if (p === "claude" && summary(); as s) { <div class="quota"><av-quota [quota]="s.quota.claude" [now]="now()" /></div> }
            @if (p === "codex" && summary(); as s) { <div class="quota"><av-quota [quota]="s.quota.codex ?? null" [now]="now()" [codex]="true" /></div> }
          </section>
        }
      }
      @let others = rest(list);
      @if (others.length > 0) {
        <section class="card idle">
          <header><h3>{{ t.agents.othersTitle }}</h3></header>
          <p class="soft small">{{ t.agents.othersNote }}</p>
          <table>
            <thead><tr><th>{{ t.agents.columns.agent }}</th><th>{{ t.agents.columns.state }}</th><th>{{ t.agents.columns.place }}</th></tr></thead>
            <tbody>@for (a of others; track a.path) { <tr><td><b>{{ a.name }}</b></td><td>{{ a.note }}</td><td class="mono">{{ a.path }}</td></tr> }</tbody>
          </table>
        </section>
      }
    </div>
    @if (agents() !== null) { <p class="soft small">{{ t.agents.searchNote }}</p> }
  `,
  styles: `
    :host { display: block; padding: 12px 16px 6px; background: var(--panel); border-bottom: 1px solid var(--line); max-height: 60vh; overflow: auto; }
    h2 { font-size: 14px; margin: 0 0 8px; }
    .head { display: flex; gap: 12px; align-items: center; margin: 18px 0 10px; }
    .head h2 { margin: 0; }
    .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(380px, 1fr)); gap: 12px; align-items: start; }
    .card { border: 1px solid var(--line); border-radius: 10px; background: var(--bg); padding: 12px 16px; }
    .card.idle { background: transparent; }
    .card header { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
    .card h3 { font-size: 15px; margin: 0; }
    .badge { font-size: 11.5px; padding: 1px 8px; border-radius: 99px; border: 1px solid var(--line); color: var(--soft); }
    .badge.ok { border-color: var(--accent); color: var(--accent); }
    dl { display: grid; grid-template-columns: max-content 1fr; gap: 4px 14px; margin: 0; font-size: 13px; }
    dt { color: var(--soft); font-size: 12px; padding-top: 1px; }
    dd { margin: 0; }
    .further { margin-top: 10px; padding-top: 8px; border-top: 1px dashed var(--line); }
    .further ul { margin: 2px 0; padding-left: 18px; font-size: 12px; color: var(--soft); }
    .quota { margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--line); }
    table { border-collapse: collapse; width: 100%; font-size: 13px; }
    th { text-align: left; font-size: 11px; letter-spacing: .07em; text-transform: uppercase; color: var(--soft); padding: 3px 12px 4px 0; }
    td { vertical-align: top; padding: 4px 12px 4px 0; border-top: 1px solid var(--line); color: var(--soft); }
    .mono { font-family: var(--mono); font-size: 12px; overflow-wrap: anywhere; }
    .block { display: block; margin-top: 2px; }
    .soft { color: var(--soft); }
    .small { font-size: 12.5px; margin: 6px 0; }
    .warn { background: var(--look); border-left: 3px solid var(--look-rule); padding: 7px 12px; }
  `,
})
export class AgentsComponent {
  readonly t = T();
  readonly providers = PROVIDERS;
  readonly names = providerNames;
  readonly agents = input.required<AgentInfo[] | null>();
  readonly summary = input.required<Summary | null>();
  readonly now = input.required<number>();
  readonly chosen = output<Choice>();
  readonly searching = input.required<boolean>();
  readonly again = output<void>();
  readonly stop = output<void>();

  hasUsed(list: AgentInfo[]): boolean {
    return list.some((a) => a.used);
  }
  readonly of = agentsOf;
  readonly rest = otherAgents;
  signIn = signInText;
}
