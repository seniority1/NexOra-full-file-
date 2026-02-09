const phrases = [
  "deploy bots easily",
  "buy coins instantly",
  "manage your panels",
  "launch automation in 1 click"
];

let index = 0;
const textElement = document.getElementById("dynamic-text");

function changeText() {
  textElement.style.opacity = 0;

  setTimeout(() => {
    textElement.textContent = phrases[index];
    textElement.style.opacity = 1;

    index = (index + 1) % phrases.length;
  }, 500);
}

setInterval(changeText, 2000);
changeText();