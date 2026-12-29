import { pointRef } from "./names.js";
import { ChangeDetectionStrategy, Component, computed, input, output, signal, type OnDestroy } from "@angular/core";
import { queryReview, type ReviewHistory } from "./api.js";
import { affected, causeLabel, comparisonKey, fileChanged, fileLabel, overview, standardValue, stateLabel, type ComparedFile, type Comparison } from "./comparison.js";
import { FileDiffComponent } from "./diff.component.js";
import { T } from "./i18n/index.js";
import { dateText, decisionLabel, findingLabel, verdictLabel } from "./review.js";

@Component({
  selector: "av-comparison", imports: [FileDiffComponent], changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./comparison.component.html", styleUrl: "./comparison.component.css",
})
export class ComparisonComponent implements OnDestroy {
  readonly pointRef = pointRef;
  readonly history = input.required<ReviewHistory>();
  readonly point = output<string>();
  readonly t = T().compare;
  readonly tc = T().cycles;
  readonly ai = T().shell.tags.ai;
  readonly date = dateText;
  readonly decision = decisionLabel;
  readonly verdict = verdictLabel;
  readonly finding = findingLabel;
  readonly cause = causeLabel;
  readonly label = stateLabel;
  readonly standardValue = standardValue;
  readonly fileLabel = fileLabel;
  readonly keys: Record<string, string> = this.t.keys;
  readonly kinds: Record<string, string> = this.t.kinds;
  readonly tabs = ["points", "files", "standard", "dependencies", "findings"] as const;
  readonly tab = signal<typeof this.tabs[number]>("points");
  readonly reference = signal("");
  readonly target = signal("");
  readonly left = computed(() => this.reference() || this.history().states[0]?.id || "");
  readonly labels = computed(() => [this.left(), this.target()].map((id) => {
    const s = this.history().states.find((x) => x.id === id);
    return s ? stateLabel(s) : this.t.working;
  }));
  readonly busy = signal(false);
  readonly error = signal("");
  readonly selection = signal<ComparedFile | null>(null);
  readonly all = signal(false);
  readonly search = signal("");
  readonly limit = signal(40);
  readonly pathLimit = signal(10);
  private readonly result = signal<{ key: string; data: Comparison } | null>(null);
  private readonly key = computed(() => comparisonKey(this.history()) + "/" + this.left() + "/" + this.target());
  readonly obsolete = computed(() => !!this.result() && this.result()!.key !== this.key());
  readonly data = computed(() => this.obsolete() ? null : this.result()?.data ?? null);
  readonly counts = computed(() => this.data() && overview(this.data()!));
  private readonly filter = computed(() => this.search().trim().toLowerCase());
  readonly files = computed(() => this.data()?.files.filter((f) =>
    (this.all() || fileChanged(f)) && f.path.toLowerCase().includes(this.filter())) ?? []);
  readonly points = computed(() => this.data()?.points.filter((p) =>
    (this.all() || affected(p)) && (p.id.toLowerCase().includes(this.filter()) ||
      p.files.some((id) => this.data()!.files[id]!.path.toLowerCase().includes(this.filter())))) ?? []);
  readonly pointsWithNewCriteria = computed(() => this.data()?.points.filter((p) => p.criterion || (this.data()?.comparable && p.must !== p.wasMust)) ?? []);
  readonly stalePaths = computed(() => new Map(this.data()?.points.map((p) =>
    [p.id, new Set(p.reasons?.flatMap((r) => r.kind === "file" ? [r.path] : []))])));
  readonly otherReasons = computed(() => new Map(this.data()?.points.map((p) =>
    [p.id, p.reasons?.filter((r) => !(p.criterion && r.kind === "criterion") && (r.kind !== "file" || !this.paths().has(r.path))).map(causeLabel)])));
  readonly paths = computed(() => new Map(this.data()?.files.map((f) => [f.path, f])));
  readonly facts = computed(() => {
    const f = this.data()?.facts;
    if (!f) return [];
    return [
      ...f.relations.map(({ item: r, added }) => ({ added, kind: this.t.import, path: r.from, detail: "→ " + r.to, line: r.line })),
      ...f.effects.map(({ item: e, added }) => ({ added, kind: this.t.effect, path: e.file, detail: this.kinds[e.kind], line: e.line })),
      ...f.packages.map(({ item: p, added }) => ({ added, kind: this.t.package, path: p.path, detail: p.why === "scope" ? this.t.packageReasons : p.why === "deep" ? this.t.depth : this.t.failedPackage, line: null })),
      ...f.tests.map((path) => ({ added: null, kind: this.t.test, path, detail: "", line: null })),
    ];
  });
  private sequence = 0;
  ngOnDestroy() { this.sequence++; }
  reset() {
    this.sequence++;
    this.error.set("");
    this.result.set(null);
    this.selection.set(null);
    this.busy.set(false);
    this.show("points");
  }
  show(tab: typeof this.tabs[number]) {
    this.tab.set(tab);
    this.limit.set(40);
    this.pathLimit.set(10);
    this.all.set(false);
    this.search.set("");
  }
  swap() {
    const left = this.left();
    this.reference.set(this.target());
    this.target.set(left);
    this.reset();
    void this.compare();
  }
  async compare() {
    this.reset();
    const sequence = this.sequence, key = this.key();
    const { project, revision, basis } = this.history();
    this.busy.set(true);
    try {
      const data = await queryReview("/api/compare", { project, revision, basis, left: this.left(), right: this.target() || null });
      if (sequence !== this.sequence) return;
      if (key !== this.key() || data.project !== project || data.revision !== revision) this.error.set(T().status.historyChanged);
      else {
        this.result.set({ key, data });
        if (!this.points().length) this.show("files");
      }
    } catch (e) { if (sequence === this.sequence) this.error.set((e as Error).message); }
    finally { if (sequence === this.sequence) this.busy.set(false); }
  }
  readonly changed = T().status.historyChanged;
  more() { this.limit.update((n) => n + 40); }
  morePaths() { this.pathLimit.update((n) => n + 30); }
}
