import { db } from "../client";

export async function getTrainersByOrganization(organizationId: string) {
	return db.trainer.findMany({
		where: { organizationId },
		orderBy: { name: "asc" },
	});
}

export async function createTrainer(data: {
	organizationId: string;
	name: string;
	location?: string | null;
}) {
	return db.trainer.create({
		data,
	});
}
