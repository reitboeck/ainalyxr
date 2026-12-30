/** Only the local, read-only inspection may receive earlier file contents. */
export interface EarlierProject {
  id: string;
  detached: boolean;
  root: string | null;
  recorded: string[];
  requested: string | null;
  separate: boolean;
  canConfirm: boolean;
}
export interface OriginInspection extends EarlierProject {
  files: { name: string; bytes: number; readable: boolean }[];
  token: string;
  complete: boolean;
}
export interface OriginPage { text: string; next: number | null }
