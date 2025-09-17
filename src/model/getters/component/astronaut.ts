import type {
	CapsuleAssignment,
	ComponentDefinition,
	ComponentID,
} from "../../../model";
import { getComponent, isComponentOfType } from "../component";
import { selector } from "../wrappers";
import { getComponentDefinition } from "./definition";

export const getCapsuleDefinitionOfAstronaut = selector(
	(
		model,
		astronautID: ComponentID,
		capsuleAssignments: CapsuleAssignment[],
		onlyWorking: boolean
	) => {
		const component = getComponent(model, astronautID);
		if (!isComponentOfType(model, component, "astronaut"))
			throw new Error("component is not astronaut");

		const assignment = capsuleAssignments.find(({ astronautIDs }) =>
			astronautIDs.includes(astronautID)
		);

		if (assignment === undefined) return;
		const { capsuleID } = assignment;

		const capsule = getComponent(model, capsuleID);
		if (onlyWorking && capsule.damaged) return;
		const definition = getComponentDefinition(model, capsule.type);
		return definition as ComponentDefinition<"capsule">;
	}
);
