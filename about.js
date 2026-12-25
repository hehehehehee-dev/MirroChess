import { count } from './engagement.js'
count()
import './analytics.js'
const diagram = document.querySelector("#diagram");
const position = [
  "rnb..rk.",
  "ppq..ppp",
  "...bpn..",
  "..pp....",
  "...P....",
  "..PBPNB.",
  "PP...PPP",
  "RN.QK..R",
].join("");
function draw(move) {
  const squares = [...position];
  const changes =
    move === "castle" ? [60, 62, 63, 61] : move === "knight" ? [45, 28] : [];
  for (let i = 0; i < changes.length; i += 2) {
    squares[changes[i + 1]] = squares[changes[i]];
    squares[changes[i]] = ".";
  }
  diagram.replaceChildren(
    ...squares.map((piece, i) => {
      const square = document.createElement("div");
      if (changes.includes(i)) square.className = "changed";
      if (piece !== ".") {
        const img = document.createElement("img");
        img.alt = "";
        img.src =
          "./pieces/" +
          (piece === piece.toUpperCase() ? "w" : "b") +
          piece.toUpperCase() +
          ".svg";
        square.append(img);
      }
      return square;
    }),
  );
}
draw();
for (const choice of document.querySelectorAll("[data-move]")) {
  choice.addEventListener("click", () => {
    const move = choice.dataset.move;
    draw(move);
    for (const button of document.querySelectorAll("[data-move]"))
      button.setAttribute("aria-pressed", String(button === choice));
    const result =
      move === "castle"
        ? "You castled. In the demo, Hikaru played 8.Ne5."
        : "You matched Hikaru’s 8.Ne5 in the demo.";
    diagram.setAttribute("aria-label", result);
    document.querySelector("#answer").textContent =
      result +
      " Black replied 8…Nbd7 in the original game. Which plan would you rather play?";
  });
}
const video = document.querySelector("video");
const screen = document.querySelector("#screen");
const viewer = document.querySelector(".viewer");
const compact = matchMedia("(max-width: 780px)");
let current = document.querySelector("[data-file]");
function placeVideo() {
  const target = compact.matches ? current : viewer;
  if (screen.parentNode !== target) target.append(screen);
}
for (const chapter of document.querySelectorAll("[data-file]")) {
  chapter.addEventListener("toggle", () => {
    if (!chapter.open) {
      if (chapter === current) video.pause();
      return;
    }
    if (chapter === current) return;
    current = chapter;
    const file = "./guides/" + chapter.dataset.file;
    video.pause();
    video.poster = file + ".jpg";
    video.src = file + ".mp4";
    video.setAttribute(
      "aria-label",
      chapter.querySelector("summary").textContent,
    );
    placeVideo();
  });
}
placeVideo();
compact.addEventListener("change", placeVideo);
