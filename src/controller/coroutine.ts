import type { Choice, Decision } from "../model";

export type Coroutine<R = void> = Generator<Decision, R, Choice>;
