import type { Choice, Decision, Model } from "../model";
import type { LogObject } from "./logging";

export type Coroutine<R = void> = Generator<Decision, R, Choice>;

export interface Game {
	state: Model;
	logs: LogObject[];
	history: Record<string, Model>;
}
