// Génère public/intro.mp4 : montage Ken Burns des visuels du projet
// + cartouche final logo sur navy. Nécessite ffmpeg dans le PATH.
// Usage : node scripts/make-intro.mjs
import { execSync } from "node:child_process";
import { mkdirSync, rmSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const img = (f) => join(root, "public", "images", f);
const tmp = join(root, "public", ".intro-tmp");

const CLIPS = [
  { file: "hero-accueil.jpg", secs: 2.4 },
  { file: "priere-espoir.jpg", secs: 2.2 },
  { file: "evenement-communaute.jpg", secs: 2.2 },
  { file: "annonce-lumiere.jpg", secs: 2.0 },
  { file: "equipe-01.jpg", secs: 1.8 },
  { file: "equipe-03.jpg", secs: 1.8 },
  { file: "equipe-05.jpg", secs: 1.8 },
  { file: "equipe-07.jpg", secs: 1.8 },
];
const LOGO_SECS = 3.2;
const FPS = 30;

mkdirSync(tmp, { recursive: true });
const run = (cmd) => {
  console.log(">", cmd.slice(0, 140) + (cmd.length > 140 ? "…" : ""));
  execSync(cmd, { stdio: "inherit", cwd: root });
};

const segs = [];

// Segments Ken Burns : zoom progressif + fondu entrée/sortie vers le noir
CLIPS.forEach(({ file, secs }, i) => {
  const out = join(tmp, `seg${String(i).padStart(2, "0")}.mp4`);
  const vf =
    `scale=2560:-2,` +
    `zoompan=z='min(1+0.0016*on,1.14)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':` +
    `d=1:s=1920x1080:fps=${FPS},` +
    `fade=t=in:st=0:d=0.7,fade=t=out:st=${secs - 0.7}:d=0.7,format=yuv420p`;
  run(
    `ffmpeg -y -loop 1 -framerate ${FPS} -t ${secs} -i "${img(file)}" ` +
      `-vf "${vf}" -c:v libx264 -preset medium -crf 21 -an "${out}"`
  );
  segs.push(out);
});

// Cartouche final : fond navy + logo
const logoSeg = join(tmp, "seg-logo.mp4");
run(
  `ffmpeg -y -f lavfi -i "color=c=#071b4a:s=1920x1080:d=${LOGO_SECS}:r=${FPS}" ` +
    `-loop 1 -framerate ${FPS} -t ${LOGO_SECS} -i "${join(root, "public", "logo-mont-sinai.jpg")}" ` +
    `-filter_complex "[1:v]scale=440:-1[logo];[0:v][logo]overlay=(W-w)/2:(H-h)/2-30,` +
    `fade=t=in:st=0:d=0.8,fade=t=out:st=${LOGO_SECS - 0.8}:d=0.8,format=yuv420p[v]" ` +
    `-map "[v]" -c:v libx264 -preset medium -crf 21 -an "${logoSeg}"`
);
segs.push(logoSeg);

// Concat
const listFile = join(tmp, "list.txt");
const { writeFileSync } = await import("node:fs");
writeFileSync(listFile, segs.map((s) => `file '${s.replace(/\\/g, "/")}'`).join("\n"));

const intro = join(root, "public", "intro.mp4");
run(
  `ffmpeg -y -f concat -safe 0 -i "${listFile}" -c copy -movflags +faststart "${intro}"`
);

// Poster : image du milieu de la vidéo
run(
  `ffmpeg -y -ss 8 -i "${intro}" -frames:v 1 -q:v 3 "${join(root, "public", "intro-poster.jpg")}"`
);

rmSync(tmp, { recursive: true, force: true });
console.log("OK →", intro);
