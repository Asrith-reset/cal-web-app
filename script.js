const display = document.getElementById("display");
const history = document.getElementById("history");
const historyList = document.getElementById("historyList");
const clearHistoryButton = document.getElementById("clearHistory");
const calculator = document.querySelector(".calculator");
const keys = document.querySelectorAll(".key");
const savedHistory = [];

const state = {
  current: "0",
  stored: null,
  operator: null,
  waitingForNext: false,
  justEvaluated: false,
  error: false
};

const operatorLabels = {
  "+": "+",
  "-": "-",
  "*": "x",
  "/": "\u00f7"
};

function updateDisplay() {
  display.textContent = state.current;
  calculator.classList.toggle("has-error", state.error);
}

function renderHistory() {
  historyList.innerHTML = "";

  if (savedHistory.length === 0) {
    const emptyItem = document.createElement("li");
    emptyItem.className = "history-empty";
    emptyItem.textContent = "No calculations yet";
    historyList.append(emptyItem);
    return;
  }

  savedHistory.forEach((entry) => {
    const listItem = document.createElement("li");
    const button = document.createElement("button");
    const expression = document.createElement("span");
    const result = document.createElement("span");

    button.className = "history-item";
    button.type = "button";
    button.dataset.historyResult = entry.result;
    button.setAttribute("aria-label", `Use result ${entry.result} from ${entry.expression}`);

    expression.className = "history-expression";
    expression.textContent = entry.expression;

    result.className = "history-result";
    result.textContent = entry.result;

    button.append(expression, result);
    listItem.append(button);
    historyList.append(listItem);
  });
}

function addHistoryEntry(expression, result) {
  savedHistory.unshift({ expression, result });
  if (savedHistory.length > 8) savedHistory.pop();
  renderHistory();
}

function resetAll() {
  state.current = "0";
  state.stored = null;
  state.operator = null;
  state.waitingForNext = false;
  state.justEvaluated = false;
  state.error = false;
  history.textContent = "";
  updateDisplay();
}

function clearErrorIfNeeded() {
  if (!state.error) return false;
  resetAll();
  return true;
}

function inputNumber(number) {
  if (clearErrorIfNeeded()) {
    state.current = number;
  } else if (state.waitingForNext || state.justEvaluated) {
    state.current = number;
  } else if (state.current === "0") {
    state.current = number;
  } else {
    state.current += number;
  }

  state.waitingForNext = false;
  state.justEvaluated = false;
  updateDisplay();
}

function inputDecimal() {
  if (clearErrorIfNeeded()) {
    state.current = "0.";
  } else if (state.waitingForNext || state.justEvaluated) {
    state.current = "0.";
  } else if (!state.current.includes(".")) {
    state.current += ".";
  }

  state.waitingForNext = false;
  state.justEvaluated = false;
  updateDisplay();
}

function toggleSign() {
  if (clearErrorIfNeeded()) return;
  if (state.current === "0") return;
  state.current = state.current.startsWith("-")
    ? state.current.slice(1)
    : `-${state.current}`;
  updateDisplay();
}

function toPercent() {
  if (clearErrorIfNeeded()) return;
  const value = Number(state.current);
  if (!Number.isFinite(value)) return;
  state.current = formatResult(value / 100);
  updateDisplay();
}

function deleteLast() {
  if (clearErrorIfNeeded()) return;
  if (state.waitingForNext || state.justEvaluated || state.current.length <= 1) {
    state.current = "0";
    state.justEvaluated = false;
  } else if (state.current.length === 2 && state.current.startsWith("-")) {
    state.current = "0";
  } else {
    state.current = state.current.slice(0, -1);
  }
  updateDisplay();
}

function chooseOperator(nextOperator) {
  if (clearErrorIfNeeded()) return;

  const currentValue = Number(state.current);

  if (state.operator && !state.waitingForNext) {
    const result = calculate(state.stored, currentValue, state.operator);
    if (result === null) return showError("Cannot divide by zero");
    state.current = formatResult(result);
    state.stored = result;
  } else {
    state.stored = currentValue;
  }

  state.operator = nextOperator;
  state.waitingForNext = true;
  state.justEvaluated = false;
  history.textContent = `${formatResult(state.stored)} ${operatorLabels[nextOperator]}`;
  updateDisplay();
}

function evaluateExpression() {
  if (clearErrorIfNeeded()) return;
  if (!state.operator || state.stored === null) return;

  const currentValue = Number(state.current);
  const result = calculate(state.stored, currentValue, state.operator);

  if (result === null) return showError("Cannot divide by zero");

  const expression = `${formatResult(state.stored)} ${operatorLabels[state.operator]} ${formatResult(currentValue)}`;
  const resultText = formatResult(result);

  history.textContent = `${expression} =`;
  state.current = resultText;
  state.stored = null;
  state.operator = null;
  state.waitingForNext = false;
  state.justEvaluated = true;
  addHistoryEntry(`${expression} =`, resultText);
  updateDisplay();
}

function calculate(firstValue, secondValue, operator) {
  switch (operator) {
    case "+":
      return firstValue + secondValue;
    case "-":
      return firstValue - secondValue;
    case "*":
      return firstValue * secondValue;
    case "/":
      return secondValue === 0 ? null : firstValue / secondValue;
    default:
      return secondValue;
  }
}

function formatResult(value) {
  if (!Number.isFinite(value)) return "Error";
  const rounded = Number.parseFloat(value.toPrecision(12));
  return rounded.toString();
}

function showError(message) {
  state.current = message;
  state.stored = null;
  state.operator = null;
  state.waitingForNext = false;
  state.justEvaluated = false;
  state.error = true;
  history.textContent = "";
  updateDisplay();
}

function handleButtonClick(event) {
  const button = event.target.closest("button");
  if (!button) return;

  if (button.dataset.historyResult) {
    state.current = button.dataset.historyResult;
    state.stored = null;
    state.operator = null;
    state.waitingForNext = false;
    state.justEvaluated = true;
    state.error = false;
    history.textContent = "From history";
    updateDisplay();
    return;
  }

  if (button.dataset.number) inputNumber(button.dataset.number);
  if (button.dataset.operator) chooseOperator(button.dataset.operator);

  switch (button.dataset.action) {
    case "clear":
      resetAll();
      break;
    case "delete":
      deleteLast();
      break;
    case "percent":
      toPercent();
      break;
    case "sign":
      toggleSign();
      break;
    case "decimal":
      inputDecimal();
      break;
    case "equals":
      evaluateExpression();
      break;
    default:
      break;
  }
}

function handleKeyboard(event) {
  const key = event.key;

  if (/^[0-9]$/.test(key)) {
    inputNumber(key);
    flashKey(`[data-number="${key}"]`);
    return;
  }

  if (["+", "-", "*", "/"].includes(key)) {
    chooseOperator(key);
    flashKey(`[data-operator="${key}"]`);
    return;
  }

  if (key === "." || key === ",") {
    inputDecimal();
    flashKey('[data-action="decimal"]');
    return;
  }

  if (key === "Enter" || key === "=") {
    event.preventDefault();
    evaluateExpression();
    flashKey('[data-action="equals"]');
    return;
  }

  if (key === "Backspace") {
    deleteLast();
    flashKey('[data-action="delete"]');
    return;
  }

  if (key === "Escape") {
    resetAll();
    flashKey('[data-action="clear"]');
    return;
  }

  if (key === "%") {
    toPercent();
    flashKey('[data-action="percent"]');
  }
}

function flashKey(selector) {
  const key = document.querySelector(selector);
  if (!key) return;
  key.classList.add("is-pressed");
  window.setTimeout(() => key.classList.remove("is-pressed"), 120);
}

document.querySelector(".keypad").addEventListener("click", handleButtonClick);
historyList.addEventListener("click", handleButtonClick);
clearHistoryButton.addEventListener("click", () => {
  savedHistory.length = 0;
  renderHistory();
});
window.addEventListener("keydown", handleKeyboard);

calculator.addEventListener("pointermove", (event) => {
  const bounds = calculator.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - 0.5;
  const y = (event.clientY - bounds.top) / bounds.height - 0.5;
  calculator.style.setProperty("--tilt-x", `${x * 7}deg`);
  calculator.style.setProperty("--tilt-y", `${y * -7}deg`);
});

calculator.addEventListener("pointerleave", () => {
  calculator.style.setProperty("--tilt-x", "0deg");
  calculator.style.setProperty("--tilt-y", "0deg");
});

keys.forEach((key) => {
  key.addEventListener("pointerup", () => key.blur());
});

resetAll();
renderHistory();
