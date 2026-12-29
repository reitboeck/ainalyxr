import { InlineActionDirective } from "./inline-action.directive.js";
import { StepHelpComponent } from "./step-help.component.js";
import { NgTemplateOutlet } from "@angular/common";
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from "@angular/core";
import type { EnvChoice, Frame, FrameOption, Position, Summary } from "./api.js";
import { frameGuide, frameLine, optionBrief, optionHits, pathPieces, THREATS } from "./classification.js";
import { T } from "./i18n/index.js";
import { WhenComponent } from "./when.component.js";
import type { Jump } from "./overview.component.js";

/**
 * The frame: what the review is held for. Two decisions stand before the first question to a
 * model, and both are the user's: where the software is to run, and what the review assumes
 * about its source. ainalyxr proposes neither. It shows at an environment what it has read
 * against it, and never says that one fits.
 *
 * The page asks: two numbered questions with radio buttons. The first unanswered one is
 * marked as the one to answer now; an answered one folds to a line with "Ändern", so that
 * the next one stands in view. A user who does not know the app must see what to click.
 *
 * Nothing is stored here: a click is a change the service takes or refuses, and a radio
 * button shows the stored answer, not the click. Only which question is unfolded, the form
 * for a new catalogue and "change although laid down" live here.
 */
@Component({
  selector: "av-frame",
  imports: [InlineActionDirective, StepHelpComponent, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host { display: block; padding: 16px 26px 70px; font-size: 13.5px; }
    .wrap { max-width: 860px; }
    h1 { font-size: 19px; margin: 0 0 6px; }
    h2 { font-size: 15.5px; margin: 0; }
    h3 { font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: var(--soft); margin: 14px 0 4px; }
    p { margin: 0 0 8px; max-width: 96ch; }
    a { color: var(--link); cursor: pointer; } a:hover { text-decoration: underline; }
    .soft { color: var(--soft); } .small { font-size: 12.5px; } .mono { font-family: var(--mono); font-size: 12px; }
    .warn { background: var(--look); border-left: 3px solid var(--look-rule); border-radius: 0 8px 8px 0; padding: 7px 12px; margin: 10px 0; }
    .state { font-weight: 600; margin: 10px 0 12px; }
    .state.open { color: var(--accent); }
    .q { background: var(--panel); border: 1px solid var(--line); border-radius: 10px; padding: 12px 16px 14px; margin: 0 0 12px; }
    .q.now { border: 2px solid var(--accent-rule); padding: 11px 15px 13px; }
    .qh, .line { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
    .qh { margin-bottom: 8px; }
    .line b { font-size: 14.5px; overflow-wrap: anywhere; }
    .num { flex: none; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 650; background: var(--chrome); color: var(--soft); }
    .q.now .num { background: var(--accent); color: var(--accent-ink); }
    .num.ok { background: var(--fact); color: var(--fact-edge); }
    .chip { margin-left: auto; font-size: 12px; font-weight: 600; padding: 2px 10px; border-radius: 10px; background: var(--sel); color: var(--ink); border: 1px solid var(--accent-rule); }
    .change { margin-left: auto; }
    .opts { display: grid; gap: 6px; margin: 8px 0; }
    .opt { display: grid; grid-template-columns: 18px minmax(0, 1fr); gap: 2px 10px; align-items: start; padding: 8px 12px; border: 1px solid var(--line); border-radius: 8px; cursor: pointer; background: var(--bg); }
    .opt:hover { border-color: var(--env-rule); }
    .opt:focus-within { outline: 2px solid var(--accent-rule); outline-offset: 1px; }
    .opt.on { border-color: var(--env-rule); background: var(--env); }
    .opt.off { cursor: default; opacity: .7; }
    .opt input { margin: 3px 0 0; padding: 0; width: 15px; height: 15px; accent-color: var(--env-edge); cursor: inherit; }
    .opt > div { display: grid; gap: 1px; min-width: 0; }
    .opt b { font-size: 14px; }
    .opt .say { font-size: 12.5px; color: var(--soft); }
    .brief { font-size: 12.5px; }
    .brief.against { color: var(--look-edge); }
    .brief.position, .brief.plain { color: var(--soft); }
    .brief a { margin-left: 6px; }
    .hit { display: block; font-size: 12.5px; border-left: 3px solid var(--look-rule); padding: 1px 0 1px 8px; margin: 6px 0 3px; }
    .hit .says, .hit .read { display: block; }
    .hit a { margin-right: 8px; }
    /* A location is a box of its own: short ones stand side by side, a long one takes its own
       line and wraps at its slashes (<wbr>), and only a single piece wider than the line
       breaks inside. Several locations never run into each other. */
    a.place { display: inline-block; max-width: 100%; vertical-align: top; overflow-wrap: anywhere; }
    .hitnote { display: block; font-size: 12px; color: var(--soft); margin-top: 2px; }
    .sub { margin: 8px 0 0 34px; }
    .op { border-left: 3px solid var(--env-rule); padding: 2px 0 4px 12px; margin: 4px 0 8px 28px; }
    button, input, select { font: inherit; font-size: 12.5px; padding: 3px 10px; border-radius: 6px; border: 1px solid var(--line); background: var(--panel); color: var(--ink); }
    button { cursor: pointer; } button:disabled { opacity: .5; cursor: default; }
    button.go { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); font-weight: 600; font-size: 14px; padding: 6px 16px; }
    .pos { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; font-size: 12.5px; margin: 4px 0; }
    .new { margin-top: 8px; padding: 8px 12px; border: 1px solid var(--env-rule); border-radius: 8px; background: var(--env); display: grid; gap: 6px; max-width: 620px; }
    .new label { display: grid; grid-template-columns: 100px minmax(0, 1fr); gap: 8px; align-items: center; font-size: 12.5px; }
    .new input { background: var(--bg); }
    .row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .foot { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; margin: 4px 0 18px; }
    details { margin-top: 10px; } summary { cursor: pointer; color: var(--soft); font-size: 12.5px; }
  `,
  template: `
    @let f = summary().frame;
    @let g = guide();
    <div class="wrap">
      <h1>{{ t.title }}</h1>
      <p>{{ t.intro }}</p>
      <av-step-help step="frame" />
      <p class="state" [class.open]="g.now !== null" role="status">{{ g.head }}</p>

      <section class="q" [class.now]="g.now === 'env'" aria-labelledby="q-env">
        @if (!envOpen()) {
          <div class="line">
            <span class="num ok" aria-hidden="true">✓</span>
            <span class="soft" id="q-env">{{ t.envLabel }}</span> <b>{{ line().env }}</b>
            <button class="change" (click)="editing.set('env')">{{ t.change }}</button>
          </div>
          <div class="sub">
            @if (f.problem) { <p class="warn" role="status">{{ f.problem }}</p> }
            @if (f.choice?.kind === "unknown") {
              <p class="soft small">{{ t.unknownSay }}</p>
            }
            @if (f.environment; as e) {
              <p class="small">{{ follows(e.tighten.length, e.own.length) }}{{ e.builtIn ? t.proposalNote(f.proposal) : "" }}
                <a avAction (click)="env.emit()">{{ e.picture ? t.seeWithPicture : t.see }}</a></p>
              @if (chosenOption(); as o) {
                @if (o.against > 0) { <span class="brief against">{{ t.againstChosen }}</span> }
                <ng-container *ngTemplateOutlet="against; context: { $implicit: o }" />
              }
              <ng-container *ngTemplateOutlet="position" />
            }
            @if (fixed()) { <p class="soft small">{{ t.fixedNote }}</p> }
          </div>
        } @else {
          <div class="qh">
            <span class="num" aria-hidden="true">1</span>
            <h2 id="q-env">{{ t.envQuestion }}</h2>
            @if (g.now === "env") { <span class="chip">{{ t.pickAnswer }}</span> }
            @else if (g.envDone) { <button class="change" (click)="editing.set(null)">{{ t.keep }}</button> }
          </div>
          @if (f.choice !== null && f.problem) { <p class="warn" role="status">{{ f.problem }}</p> }
          @if (fixed()) {
            <p class="warn">{{ t.fixedWarn }}
              @if (!unlocked()) { <button (click)="unlocked.set(true)">{{ t.changeAnyway }}</button> }</p>
          }
          <p class="soft small">{{ t.readNote(readLine()) }}</p>
          <div class="opts" role="radiogroup" aria-labelledby="q-env">
            @for (o of simple(); track o.key) {
              @let b = brief(o);
              <label class="opt" [class.on]="!operatorOn() && isSimple(o.key)" [class.off]="locked()">
                <input type="radio" name="av-env" [checked]="!operatorOn() && isSimple(o.key)" [disabled]="locked()" (click)="pick($event, { kind: 'simple', key: o.key })" />
                <div>
                  <b>{{ o.name }}</b>
                  <span class="say">{{ o.say }}</span>
                  @if (b.lead) {
                    <span class="brief" [class]="b.kind">{{ b.lead }}
                      @for (i of b.items; track $index) { {{ i.text }}@for (p of i.places; track $index) { <a avAction class="mono place" (click)="jump($event, p)">@for (piece of pieces(p.path); track $index) {@if (!$first) {<wbr>}{{ piece }}}:{{ p.line }}</a> } }
                      {{ b.more }}</span>
                  }
                </div>
              </label>
            }
            <label class="opt" [class.on]="operatorOn()" [class.off]="locked()">
              <input type="radio" name="av-env" [checked]="operatorOn()" [disabled]="locked()" (click)="operator.set(true)" />
              <div>
                <b>{{ t.operator }}</b>
                <span class="say">{{ t.operatorSay }}
                  {{ t.catalogues(catalogues().length) }}</span>
              </div>
            </label>
            @if (operatorOn()) {
              <div class="op">
                <div class="qh">
                  <b id="q-cat">{{ t.whichCatalogue }}</b>
                  @if (f.choice?.kind !== "catalogue") { <span class="chip">{{ t.pickCatalogue }}</span> }
                </div>
                @if (f.choice !== null && f.choice.kind !== "catalogue" && f.label) { <p class="soft small">{{ t.stillHolds(f.label) }}</p> }
                <p class="soft small">{{ t.dirBefore }} <span class="mono">{{ f.catalogueDir }}</span>{{ t.dirAfter }}</p>
                <div class="opts" role="radiogroup" aria-labelledby="q-cat">
                  @for (o of catalogues(); track o.key) {
                    @let b = brief(o);
                    <label class="opt" [class.on]="isCatalogue(o.key)" [class.off]="locked()">
                      <input type="radio" name="av-cat" [checked]="isCatalogue(o.key)" [disabled]="locked()" (click)="pick($event, { kind: 'catalogue', key: o.key, position: null })" />
                      <div>
                        <b>{{ o.name }}</b>
                        <span class="say">{{ o.say }} · {{ points(o) }}{{ o.picture ? t.withPicture : t.withoutPicture }}</span>
                        @if (b.lead) {
                          <span class="brief" [class]="b.kind">{{ b.lead }}
                            @for (i of b.items; track $index) { {{ i.text }}@for (p of i.places; track $index) { <a avAction class="mono place" (click)="jump($event, p)">@for (piece of pieces(p.path); track $index) {@if (!$first) {<wbr>}{{ piece }}}:{{ p.line }}</a> } }
                            {{ b.more }}</span>
                        }
                      </div>
                    </label>
                  } @empty { <p class="soft small">{{ t.noCatalogue }}</p> }
                </div>
                @for (b of f.broken; track b.file) { <p class="soft small">{{ t.broken }} <span class="mono">{{ b.file }}</span>. {{ b.error }}</p> }
                <ng-container *ngTemplateOutlet="position" />
                @if (!creating()) { <p class="small"><a avAction (click)="creating.set(true)">{{ t.newEnv }}</a></p> }
                @else {
                  <div class="new">
                    <div class="soft small">{{ t.newSay }}</div>
                    <label>{{ t.name }} <input #cn maxlength="80" [placeholder]="t.namePlaceholder" (input)="newName.set(cn.value)" /></label>
                    <label>{{ t.owner }} <input #co maxlength="80" [placeholder]="t.ownerPlaceholder" (input)="newOwner.set(co.value)" /></label>
                    <label>{{ t.about }} <input #ca maxlength="400" [placeholder]="t.aboutPlaceholder" (input)="newAbout.set(ca.value)" /></label>
                    <div class="row">
                      <button [disabled]="locked() || newName().trim() === '' || newOwner().trim() === '' || newAbout().trim() === ''" (click)="createNow()">{{ t.createAndPick }}</button>
                      <button (click)="creating.set(false)">{{ t.cancel }}</button>
                    </div>
                  </div>
                }
              </div>
            }
            <label class="opt" [class.on]="!operatorOn() && f.choice?.kind === 'unknown'" [class.off]="locked()">
              <input type="radio" name="av-env" [checked]="!operatorOn() && f.choice?.kind === 'unknown'" [disabled]="locked()" (click)="pick($event, { kind: 'unknown' })" />
              <div>
                <b>{{ t.unknown }}</b>
                <span class="say">{{ t.unknownSay }}</span>
              </div>
            </label>
          </div>
          <p class="soft small">{{ t.envFoot(f.proposal) }}</p>
        }
      </section>

      <section class="q" [class.now]="g.now === 'threat'" aria-labelledby="q-threat">
        @if (!threatOpen()) {
          <div class="line">
            <span class="num ok" aria-hidden="true">✓</span>
            <span class="soft" id="q-threat">{{ t.threatLabel }}</span> <b>{{ line().threat }}</b>
            <button class="change" (click)="editing.set('threat')">{{ t.change }}</button>
          </div>
        } @else {
          <div class="qh">
            <span class="num" aria-hidden="true">2</span>
            <h2 id="q-threat">{{ t.threatQuestion }}</h2>
            @if (g.now === "threat") { <span class="chip">{{ t.pickAnswer }}</span> }
            @else if (g.threatDone) { <button class="change" (click)="editing.set(null)">{{ t.keep }}</button> }
          </div>
          <div class="opts" role="radiogroup" aria-labelledby="q-threat">
            @for (th of threats; track th.value) {
              <label class="opt" [class.on]="summary().threat === th.value">
                <input type="radio" name="av-threat" [checked]="summary().threat === th.value" (click)="pickThreat($event, th.value)" />
                <div><b>{{ th.label }}</b><span class="say">{{ th.say }}</span></div>
              </label>
            }
          </div>
          <p class="soft small">{{ t.nothingRuns }}</p>
        }
      </section>

      <div class="foot">
        @if (g.now === null) {
          @if (onward(); as label) { <button class="go" (click)="go.emit()">{{ label }}</button> }
          <span class="soft small">{{ t.bothChangeable }}</span>
        } @else {
          <span class="soft small">{{ g.now === "env" ? t.answerFirst : t.answerSecond }}{{ t.thenHere }}</span>
        }
      </div>

      <p class="soft small">{{ t.withoutEnv }}</p>
      <details>
        <summary>{{ t.laterTitle }}</summary>
        <p class="small">{{ t.laterText }}</p>
      </details>
    </div>

    <!-- What was read against the chosen environment: the point in its words, what was read, where. Never a bare count. -->
    <ng-template #against let-o>
      @let h = hits(o);
      @for (hit of h.list; track hit.id) {
        <span class="hit">
          <span class="says">{{ hit.says }}</span>
          <span class="read">{{ hit.read }}
            @for (p of hit.places; track $index) { <a avAction class="mono place" (click)="jump($event, p)">@for (piece of pieces(p.path); track $index) {@if (!$first) {<wbr>}{{ piece }}}:{{ p.line }}</a> }</span>
        </span>
      }
      @if (h.more) { <span class="hitnote">{{ h.more }}</span> }
      @if (h.note) { <span class="hitnote">{{ h.note }}</span> }
    </ng-template>

    <!-- Where the project stands in the picture of a chosen catalogue. It belongs to the answer, so it stays in reach when the question is folded. -->
    <ng-template #position>
      @if (chosenCatalogue(); as c) {
        @if (f.environment?.picture; as pic) {
          <h3>{{ t.positionTitle }}</h3>
          @if (pic.nodes.length === 0) {
            <p class="small">{{ t.noNodes }} <a avAction (click)="env.emit()">{{ t.describe }}</a></p>
          } @else {
            <div class="pos">
              <label>{{ t.runsOn }}
                <select [disabled]="locked()" (change)="place(c.key, val($event), null)">
                  <option value="" [selected]="!pic.position">{{ t.notPlaced }}</option>
                  @for (z of pic.zones; track z) {
                    <optgroup [label]="z">@for (n of nodesIn(z); track n.id) { <option [value]="n.id" [selected]="pic.position?.node === n.id">{{ n.name }} ({{ n.kind }})</option> }</optgroup>
                  }
                </select>
              </label>
              @if (pic.position; as at) {
                <label>{{ t.as }}
                  <select [disabled]="locked()" (change)="place(c.key, at.node, val($event) || null)">
                    <option value="" [selected]="at.service === null">{{ t.noService }}</option>
                    @for (d of servicesOf(at.node); track d.id) { <option [value]="d.id" [selected]="at.service === d.id">{{ t.serviceOption(d.name, d.protocol, d.port) }}</option> }
                  </select>
                </label>
              }
              <a avAction (click)="env.emit()">{{ t.seeAndSet }}</a>
            </div>
            <p class="soft small">{{ t.positionNote }}</p>
          }
        } @else { <p class="soft small">{{ t.noPicture }}</p> }
      }
    </ng-template>
  `,
})
export class FrameComponent {
  readonly summary = input.required<Summary>();
  /** What the button below the questions leads on to, e.g. "Weiter zur Sichtung"; empty where nothing follows. */
  readonly next = input<string>("");
  readonly choose = output<EnvChoice>();
  readonly threat = output<string>();
  readonly create = output<{ name: string; owner: string; about: string }>();
  readonly open = output<Jump>();
  /** The user wants to see the chosen environment: its points, its picture, the comparison. */
  readonly env = output<void>();
  /** Both questions are answered and the user goes on. */
  readonly go = output<void>();
  /** An answered question the user has unfolded again. */
  readonly editing = signal<"env" | "threat" | null>(null);
  /** The operator's catalogues: true once that answer was clicked; null follows the stored choice. */
  readonly operator = signal<true | null>(null);
  readonly creating = signal(false);
  readonly newName = signal("");
  readonly newOwner = signal("");
  readonly newAbout = signal("");
  /** While the classification is laid down, the environment changes only after the user said so here. */
  readonly unlocked = signal(false);
  readonly t = T().frame;
  readonly threats = THREATS;
  readonly brief = optionBrief;
  readonly pieces = pathPieces;
  readonly hits = optionHits;

  readonly guide = computed(() => frameGuide(this.summary()));
  readonly line = computed(() => frameLine(this.summary()));
  readonly envOpen = computed(() => !this.guide().envDone || this.editing() === "env");
  readonly threatOpen = computed(() => !this.guide().threatDone || this.editing() === "threat");
  readonly operatorOn = computed(() => this.operator() ?? this.summary().frame.choice?.kind === "catalogue");
  readonly onward = computed(() => this.next() || null);
  readonly fixed = computed(() => this.summary().classification?.fixed != null);
  readonly locked = computed(() => this.fixed() && !this.unlocked());
  readonly simple = computed(() => this.summary().frame.options.filter((o) => o.kind === "simple"));
  readonly catalogues = computed(() => this.summary().frame.options.filter((o) => o.kind === "catalogue"));
  readonly chosenCatalogue = computed(() => { const c = this.summary().frame.choice; return c?.kind === "catalogue" && this.summary().frame.environment ? c : null; });
  /** The chosen answer among the options, with what was read against it. */
  readonly chosenOption = computed(() => {
    const c = this.summary().frame.choice;
    return c && c.kind !== "unknown" ? this.summary().frame.options.find((o) => o.kind === c.kind && o.key === c.key) ?? null : null;
  });
  readonly readLine = computed(() => {
    const r = this.summary().frame.read;
    return this.t.readLine(r.listening, r.net, r.writing, r.programs);
  });

  isSimple(key: string): boolean {
    const c = this.summary().frame.choice;
    return c?.kind === "simple" && c.key === key;
  }
  isCatalogue(key: string): boolean {
    const c = this.summary().frame.choice;
    return c?.kind === "catalogue" && c.key === key;
  }
  points(o: Pick<FrameOption, "tighten" | "own">): string {
    return this.t.points(o.tighten, o.own);
  }
  follows(tighten: number, own: number): string {
    return this.points({ tighten, own });
  }
  /**
   * An answer to the first question. The radio button is not left checked by the click: it
   * shows what the service has stored, so a refused change does not look like a made one.
   * The answer that already stands only folds the question; sending it again would drop the
   * position of a chosen catalogue.
   */
  pick(event: Event, choice: EnvChoice): void {
    event.preventDefault();
    if (this.locked()) return;
    const now = this.summary().frame.choice;
    const same = now !== null && now.kind === choice.kind && (choice.kind === "unknown" || (now.kind !== "unknown" && now.key === choice.key));
    this.operator.set(null);
    this.editing.set(null);
    if (!same || this.summary().frame.label === null) this.choose.emit(choice);
  }
  pickThreat(event: Event, value: string): void {
    event.preventDefault();
    this.editing.set(null);
    if (this.summary().threat !== value) this.threat.emit(value);
  }
  nodesIn(zone: string) {
    return this.summary().frame.environment?.picture?.nodes.filter((n) => n.zone === zone) ?? [];
  }
  servicesOf(node: string) {
    return this.summary().frame.environment?.picture?.nodes.find((n) => n.id === node)?.services ?? [];
  }
  place(key: string, node: string, service: string | null): void {
    const position: Position | null = node === "" ? null : { node, service };
    this.choose.emit({ kind: "catalogue", key, position });
  }
  /** A link inside an answer: it opens the place and does not choose the answer. */
  jump(event: Event, place: { path: string; line: number }): void {
    event.preventDefault();
    event.stopPropagation();
    this.open.emit(place);
  }
  createNow(): void {
    this.create.emit({ name: this.newName().trim(), owner: this.newOwner().trim(), about: this.newAbout().trim() });
    this.creating.set(false);
    this.operator.set(null);
    this.editing.set(null);
    this.newName.set(""); this.newOwner.set(""); this.newAbout.set("");
  }
  val(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }
}

/**
 * The window "what follows" before a classification exists: what the chosen environment
 * brings, as far as it can be said without knowing which points apply.
 */
@Component({
  selector: "av-frame-follow",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [WhenComponent],
  styles: `
    :host { display: block; padding: 10px 12px 30px; font-size: 13px; }
    p { margin: 6px 0 0; }
    .soft { color: var(--soft); } .small { font-size: 12.5px; }
    h4 { margin: 14px 0 4px; font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: var(--soft); }
    .pt { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0 8px; font-size: 12.5px; padding: 2px 0; }
    .pt b { font-family: var(--mono); font-size: 12px; color: var(--env-edge); }
    .hit { color: var(--look-edge); }
  `,
  template: `
    @let f = frame();
    @if (f.environment; as e) {
      <div><b>{{ e.name }}</b></div>
      <p class="soft small">{{ e.builtIn ? t.followBuiltIn(e.version) : t.followCatalogue(e.owner, e.version) }}</p>
      <h4>{{ t.followTighten }} ({{ e.tighten.length }})</h4>
      @for (x of e.tighten; track x.id) { <div class="pt"><span>{{ x.text }} ({{ x.id }}) · <av-when [text]="t.appliesWhen(x.when)" [hint]="x.whenHint" /></span></div> } @empty { <span class="soft small">{{ t.followNoTighten }}</span> }
      <h4>{{ t.followOwn }} ({{ e.own.length }})</h4>
      @for (p of e.own; track p.id) { <div class="pt"><span>{{ p.text }} ({{ p.id }}) · {{ p.must ? t.must : t.informs }}@if (p.state === "hit") { <span class="hit"><br>{{ t.againstIt(p.result) }}</span> }</span></div> } @empty { <span class="soft small">{{ t.none }}</span> }
      <p class="soft small">{{ t.followLater }}</p>
    } @else {
      <p class="soft small">{{ f.choice === null ? t.followNotSet : f.choice.kind === "unknown" ? t.followUnknown : (f.problem ?? "") }}</p>
      <p class="soft small">{{ t.followNoOverview }}</p>
    }
  `,
})
export class FrameFollowComponent {
  readonly frame = input.required<Frame>();
  readonly t = T().frame;
}
