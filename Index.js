// NexOra Coin Calculator – Only + / – buttons, max 10,000 coins
document.addEventListener("DOMContentLoaded", function () {
  const coinInput   = document.getElementById("coinInput");
  const priceOutput = document.getElementById("priceOutput");

  let currentCoins = 1000; // Start value

  window.changeCoins = function(amount) {
    currentCoins += amount;

    // Limits
    if (currentCoins < 500) {
      currentCoins = 500;
    }
    if (currentCoins > 10000) {  // Change this number if you want higher limit
      currentCoins = 10000;
    }

    // Update display
    coinInput.value = currentCoins.toLocaleString();
    priceOutput.textContent = "₦" + currentCoins.toLocaleString("en-NG");

    // Optional: Add pulse animation when value changes
    priceOutput.style.animation = 'none';
    priceOutput.offsetHeight; // trigger reflow
    priceOutput.style.animation = 'pulsePrice 0.5s ease';
  };

  // Initial load
  coinInput.value = currentCoins.toLocaleString();
  priceOutput.textContent = "₦" + currentCoins.toLocaleString("en-NG");
});