// Make one random hex color like #3FA9C2
function randomColor() {
  const letters = "0123456789ABCDEF";
  let color = "#";
  for (let i = 0; i < 6; i++) {
    color = color + letters[Math.floor(Math.random() * 16)];
  }
  return color;
}

// Show 5 random colors on the page
function generateColors() {
  const palette = document.getElementById("palette");
  palette.innerHTML = "";
  for (let i = 0; i < 5; i++) {
    const color = randomColor();
    const box = document.createElement("div");
    box.className = "box";
    box.style.backgroundColor = color;
    box.textContent = color;
    palette.appendChild(box);
  }
}

// Run when the button is clicked, and once when the page loads
document.getElementById("btn").addEventListener("click", generateColors);
generateColors();