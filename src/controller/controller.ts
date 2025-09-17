import type { AgencyID, Choice, Decision, Model } from "../model";
import { doGameLogic } from "./doGameLogic";
import type { Logger, LogObject } from "./logging";
import { createModel, type InitializationOptions } from "./setup/createModel";
import type { Game } from "./types";

export function* controller(
	options: InitializationOptions = {}
): Generator<
	Game & { decision: Decision },
	Game & { winningPlayer: AgencyID | null },
	Choice
> {
	const state = createModel(options);
	let lastState = structuredClone(state);

	let stateID = crypto.randomUUID();
	let nextStateID = crypto.randomUUID();

	const history: Record<string, Model> = {};

	const logs: LogObject[] = [];
	const logger: Logger =
		(type) =>
		(stringParts, ...context) =>
			logs.push({
				stateID: type === "before" ? stateID : nextStateID,
				stringParts: Array.from(stringParts),
				context,
			});

	const generator = doGameLogic(state, logger);
	let step = generator.next();

	while (true) {
		history[stateID] = lastState;

		lastState = structuredClone(state);
		stateID = nextStateID;
		nextStateID = crypto.randomUUID();

		if (step.done)
			return {
				state,
				logs,
				history,
				winningPlayer: step.value,
			};

		step = generator.next(
			yield {
				state,
				logs,
				history,
				decision: step.value,
			}
		);
	}
}

export type * from "./setup/createModel";
export * from "./setup/missions/setup";
