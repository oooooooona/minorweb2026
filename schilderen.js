const crepe = document.querySelector(".crepe-circle");
const ingredients = document.querySelectorAll(".ingredient[data-emoji]");
const ingredientCursor = document.querySelector(".ingredient-cursor");
const ingredientCursorImage = ingredientCursor?.querySelector("img");

if (crepe && ingredientCursor && ingredientCursorImage && ingredients.length > 0) {
  let selectedEmoji = "";
  let sprinkleTimer = null;
  let contextSprinkleTimer = null;
  let activeSprinkleButton = null;
  let rightPointerHandled = false;
  let rightPointerDownAt = 0;
  let rightPointerResetTimer = null;
  let pointerPosition = { x: 0, y: 0 };
  let lastPointerPosition = null;
  let shakeDistance = 0;
  let lastShakeSprinkleAt = 0;

  ingredients.forEach((ingredient) => {
    ingredient.addEventListener("click", () => {
      selectedEmoji = ingredient.dataset.emoji;
      ingredientCursorImage.src = ingredient.querySelector("img").src;
      document.body.classList.add("has-selected-ingredient");
      ingredientCursor.classList.add("visible");
      ingredientCursor.style.left = `${pointerPosition.x}px`;
      ingredientCursor.style.top = `${pointerPosition.y}px`;
      ingredients.forEach((item) => {
        item.setAttribute("aria-pressed", String(item === ingredient));
      });
    });
  });

  const isOverCrepe = (x, y, bounds) => {
    const localX = x - bounds.left;
    const localY = y - bounds.top;
    return Math.hypot(localX - bounds.width / 2, localY - bounds.height / 2) <= bounds.width / 2;
  };

  const scatterInsideCrepe = (x, y, bounds) => {
    const centerX = bounds.width / 2;
    const centerY = bounds.height / 2;
    const maxRadius = bounds.width / 2 - 16;
    const distance = Math.hypot(x - centerX, y - centerY);

    if (distance > maxRadius) {
      const scale = maxRadius / distance;
      return {
        x: centerX + (x - centerX) * scale,
        y: centerY + (y - centerY) * scale,
      };
    }

    return { x, y };
  };

  const sprinkleAtPointer = () => {
    const bounds = crepe.getBoundingClientRect();
    if (!selectedEmoji || !isOverCrepe(pointerPosition.x, pointerPosition.y, bounds)) {
      return;
    }

    const source = {
      x: pointerPosition.x - bounds.left,
      y: pointerPosition.y - bounds.top,
    };
    const landing = scatterInsideCrepe(
      source.x + (Math.random() - 0.5) * 140,
      source.y + 6 + Math.random() * 52,
      bounds,
    );
    const startLeft = `${(source.x / bounds.width) * 100}%`;
    const startTop = `${(source.y / bounds.height) * 100}%`;
    const landingLeft = `${(landing.x / bounds.width) * 100}%`;
    const landingTop = `${(landing.y / bounds.height) * 100}%`;
    const rotation = Math.round(Math.random() * 70 - 35);
    const sprinkle = document.createElement("span");
    sprinkle.className = "emoji-stamp emoji-falling";
    sprinkle.setAttribute("aria-hidden", "true");
    sprinkle.textContent = selectedEmoji;
    sprinkle.style.left = startLeft;
    sprinkle.style.top = startTop;
    crepe.append(sprinkle);

    const animation = sprinkle.animate(
      [
        { left: startLeft, top: startTop, transform: "translate(-50%, -50%) scale(0.7)" },
        {
          left: landingLeft,
          top: landingTop,
          transform: `translate(-50%, -50%) rotate(${rotation}deg) scale(1)`,
        },
      ],
      { duration: 420 + Math.random() * 220, easing: "ease-in", fill: "forwards" },
    );
    animation.onfinish = () => {
      sprinkle.style.left = landingLeft;
      sprinkle.style.top = landingTop;
      sprinkle.style.transform = `translate(-50%, -50%) rotate(${rotation}deg)`;
      sprinkle.classList.remove("emoji-falling");
      animation.cancel();
    };
  };

  const startSprinkling = () => {
    if (sprinkleTimer) {
      return;
    }

    sprinkleAtPointer();
    sprinkleTimer = window.setInterval(sprinkleAtPointer, 110);
  };

  window.addEventListener("pointermove", (event) => {
    const previousPosition = lastPointerPosition;
    pointerPosition = { x: event.clientX, y: event.clientY };
    ingredientCursor.style.left = `${event.clientX}px`;
    ingredientCursor.style.top = `${event.clientY}px`;

    if (activeSprinkleButton !== null && previousPosition) {
      const bounds = crepe.getBoundingClientRect();
      if (isOverCrepe(event.clientX, event.clientY, bounds)) {
        const distance = Math.min(
          72,
          Math.hypot(event.clientX - previousPosition.x, event.clientY - previousPosition.y),
        );
        shakeDistance += distance;
        const now = window.performance.now();
        const extraSprinkles = Math.min(2, Math.floor(shakeDistance / 32));
        if (extraSprinkles && now - lastShakeSprinkleAt >= 50) {
          shakeDistance %= 32;
          lastShakeSprinkleAt = now;
          for (let i = 0; i < extraSprinkles; i += 1) {
            sprinkleAtPointer();
          }
        }
      } else {
        shakeDistance = 0;
      }
    }

    lastPointerPosition = pointerPosition;
  });

  window.addEventListener("pointerdown", (event) => {
    pointerPosition = { x: event.clientX, y: event.clientY };
    const bounds = crepe.getBoundingClientRect();
    const isPrimaryPressOnCrepe = event.button === 0 && isOverCrepe(event.clientX, event.clientY, bounds);
    if (selectedEmoji && (isPrimaryPressOnCrepe || event.button === 2)) {
      event.preventDefault();
      activeSprinkleButton = event.button;
      lastPointerPosition = pointerPosition;
      shakeDistance = 0;
      lastShakeSprinkleAt = window.performance.now();
      if (event.button === 2) {
        rightPointerHandled = true;
        rightPointerDownAt = window.performance.now();
      }
      window.clearTimeout(contextSprinkleTimer);
      contextSprinkleTimer = null;
      window.clearTimeout(rightPointerResetTimer);
      startSprinkling();
    }
  });

  const stopSprinkling = (event) => {
    if (event?.type === "pointerup" && event.button !== activeSprinkleButton) {
      return;
    }

    window.clearInterval(sprinkleTimer);
    sprinkleTimer = null;
    const stoppedButton = activeSprinkleButton;
    activeSprinkleButton = null;
    lastPointerPosition = null;
    shakeDistance = 0;
    if (event?.type === "pointerup" && stoppedButton === 2) {
      const wasQuickClick = window.performance.now() - rightPointerDownAt < 180;
      window.clearTimeout(contextSprinkleTimer);
      contextSprinkleTimer = null;
      rightPointerResetTimer = window.setTimeout(() => {
        rightPointerHandled = false;
        rightPointerDownAt = 0;
      }, 500);
      if (wasQuickClick) {
        startSprinkling();
        contextSprinkleTimer = window.setTimeout(() => {
          contextSprinkleTimer = null;
          stopSprinkling();
        }, 330);
      }
    } else if (event && event.type !== "pointerup") {
      rightPointerHandled = false;
      rightPointerDownAt = 0;
      window.clearTimeout(rightPointerResetTimer);
    }
  };

  window.addEventListener("pointerup", stopSprinkling);
  window.addEventListener("pointercancel", stopSprinkling);
  window.addEventListener("blur", stopSprinkling);
  window.addEventListener("contextmenu", (event) => {
    if (selectedEmoji) {
      event.preventDefault();
      pointerPosition = { x: event.clientX, y: event.clientY };
      const bounds = crepe.getBoundingClientRect();
      if (isOverCrepe(event.clientX, event.clientY, bounds)) {
        if (rightPointerHandled) {
          rightPointerHandled = false;
          window.clearTimeout(rightPointerResetTimer);
          return;
        }

        window.clearTimeout(contextSprinkleTimer);
        startSprinkling();
        contextSprinkleTimer = window.setTimeout(() => {
          contextSprinkleTimer = null;
          stopSprinkling();
        }, 330);
      }
    }
  });
}
