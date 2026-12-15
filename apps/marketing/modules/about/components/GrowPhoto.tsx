import { PinnedStage } from "@shared/components/motion/PinnedStage";
import { PlayWhenVisible } from "@shared/components/motion/PlayWhenVisible";
import Image from "next/image";

import { pickClubMedia } from "./club-media";
import { ClubVideo } from "./ClubVideo";

export function GrowPhoto({
	caption,
	photoUrl,
	videoUrl,
}: {
	caption: string;
	photoUrl?: string | null;
	videoUrl?: string | null;
}) {
	const media = pickClubMedia({ photoUrl, videoUrl });
	return (
		<PlayWhenVisible id="club" data-chapter="" data-nav-tone="dark">
			<PinnedStage
				heightSvh={240}
				stageClassName="bg-plum relative isolate flex flex-col justify-center overflow-hidden px-6 py-16"
			>
				<div
					aria-hidden="true"
					className="texture-p7 ch-frame inset-0 absolute -z-10 [--texture-opacity:0.5]"
				/>
				<div className="ch-photo max-w-5xl relative mx-auto aspect-[16/10] w-full overflow-hidden rounded-lg">
					{media.kind === "photo" ? (
						<Image
							unoptimized
							src={media.src}
							alt=""
							fill
							sizes="100vw"
							loading="lazy"
							className="object-cover"
						/>
					) : (
						<ClubVideo src={media.src} poster={media.poster} />
					)}
				</div>
				<p className="ch-caption type-display-md mt-6 max-w-5xl text-white mx-auto w-full">
					{caption}
				</p>
			</PinnedStage>
		</PlayWhenVisible>
	);
}
