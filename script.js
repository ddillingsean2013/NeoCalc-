class Calculator {
    constructor(prevOperandElement, currOperandElement, historyListElement) {
        this.prevOperandElement = prevOperandElement;
        this.currOperandElement = currOperandElement;
        this.historyListElement = historyListElement;
        this.history = JSON.parse(localStorage.getItem('calc_history')) || [];
        this.clear();
        this.renderHistory();
    }

    clear() {
        this.currOperand = '0';
        this.prevOperand = '';
        this.operation = undefined;
        this.shouldResetScreen = false;
    }

    delete() {
        if (this.shouldResetScreen) {
            this.clear();
            return;
        }
        if (this.currOperand === '0') return;
        if (this.currOperand.length === 1 || this.currOperand === '-0' || (this.currOperand.startsWith('-') && this.currOperand.length === 2)) {
            this.currOperand = '0';
        } else {
            this.currOperand = this.currOperand.slice(0, -1);
        }
    }

    appendNumber(number) {
        if (this.shouldResetScreen) {
            this.currOperand = '';
            this.shouldResetScreen = false;
        }

        // 소수점이 이미 있는 경우 무시
        if (number === '.' && this.currOperand.includes('.')) return;
        
        // 0이 처음일 때 처리
        if (this.currOperand === '0') {
            if (number === '.') {
                this.currOperand = '0.';
            } else {
                this.currOperand = number;
            }
        } else {
            this.currOperand = this.currOperand.toString() + number.toString();
        }
    }

    chooseOperation(operation) {
        if (this.currOperand === '') return;
        
        if (this.prevOperand !== '') {
            this.compute();
        }
        
        this.operation = operation;
        this.prevOperand = this.currOperand;
        this.currOperand = '';
    }

    compute() {
        let computation;
        const prev = parseFloat(this.prevOperand);
        const current = parseFloat(this.currOperand);
        
        if (isNaN(prev) || isNaN(current)) return;
        
        switch (this.operation) {
            case '+':
                computation = prev + current;
                break;
            case '-':
                computation = prev - current;
                break;
            case '*':
                computation = prev * current;
                break;
            case '/':
                if (current === 0) {
                    this.currOperand = 'Error';
                    this.prevOperand = '';
                    this.operation = undefined;
                    this.shouldResetScreen = true;
                    return;
                }
                computation = prev / current;
                break;
            default:
                return;
        }

        // 부동 소수점 오차 정밀도 제어 (예: 0.1 + 0.2 = 0.3)
        computation = Math.round(computation * 1e12) / 1e12;
        
        const expression = `${this.formatDisplayNumber(prev)} ${this.getOperatorSymbol(this.operation)} ${this.formatDisplayNumber(current)}`;
        this.currOperand = computation.toString();
        
        // 연산 완료 기록 추가
        this.addHistory(expression, this.formatDisplayNumber(computation));
        
        this.prevOperand = '';
        this.operation = undefined;
        this.shouldResetScreen = true;
    }

    // 단항 연산자 (제곱, 루트, 부호전환, 퍼센트)
    applyInstantOperation(action) {
        const current = parseFloat(this.currOperand);
        if (isNaN(current)) return;

        let computation;
        let expression = '';

        switch (action) {
            case 'square':
                computation = current * current;
                expression = `sqr(${this.formatDisplayNumber(current)})`;
                break;
            case 'sqrt':
                if (current < 0) {
                    this.currOperand = 'Error';
                    this.shouldResetScreen = true;
                    return;
                }
                computation = Math.sqrt(current);
                expression = `√(${this.formatDisplayNumber(current)})`;
                break;
            case 'percent':
                computation = current / 100;
                expression = `${this.formatDisplayNumber(current)}%`;
                break;
            case 'sign':
                // 부호 전환은 기록하지 않고 화면에 바로 적용
                if (this.currOperand === '0') return;
                if (this.currOperand.startsWith('-')) {
                    this.currOperand = this.currOperand.slice(1);
                } else {
                    this.currOperand = '-' + this.currOperand;
                }
                return;
            default:
                return;
        }

        computation = Math.round(computation * 1e12) / 1e12;
        const resultFormatted = this.formatDisplayNumber(computation);
        
        this.addHistory(expression, resultFormatted);
        this.currOperand = computation.toString();
        this.shouldResetScreen = true;
    }

    getOperatorSymbol(op) {
        switch (op) {
            case '/': return '÷';
            case '*': return '×';
            default: return op;
        }
    }

    formatDisplayNumber(number) {
        const stringNumber = number.toString();
        
        if (stringNumber === 'Error') return 'Error';
        
        const integerDigits = parseFloat(stringNumber.split('.')[0]);
        const decimalDigits = stringNumber.split('.')[1];
        let integerDisplay;
        
        if (isNaN(integerDigits)) {
            integerDisplay = '';
        } else {
            integerDisplay = integerDigits.toLocaleString('en', { maximumFractionDigits: 0 });
        }
        
        if (decimalDigits != null) {
            return `${integerDisplay}.${decimalDigits}`;
        } else {
            return integerDisplay;
        }
    }

    updateDisplay() {
        if (this.currOperand === 'Error') {
            this.currOperandElement.innerText = 'Error';
        } else {
            this.currOperandElement.innerText = this.formatDisplayNumber(this.currOperand);
        }

        if (this.operation != null) {
            this.prevOperandElement.innerText = `${this.formatDisplayNumber(this.prevOperand)} ${this.getOperatorSymbol(this.operation)}`;
        } else {
            this.prevOperandElement.innerText = '';
        }
    }

    // 기록 관리
    addHistory(expression, result) {
        const item = { expression, result };
        this.history.unshift(item); // 최신 기록이 맨 위로
        
        // 최대 50개 기록 저장
        if (this.history.length > 50) {
            this.history.pop();
        }
        
        localStorage.setItem('calc_history', JSON.stringify(this.history));
        this.renderHistory();
    }

    clearHistory() {
        this.history = [];
        localStorage.removeItem('calc_history');
        this.renderHistory();
    }

    renderHistory() {
        if (!this.historyListElement) return;

        if (this.history.length === 0) {
            this.historyListElement.innerHTML = '<div class="empty-history">기록이 없습니다.</div>';
            return;
        }

        this.historyListElement.innerHTML = '';
        this.history.forEach((item, index) => {
            const div = document.createElement('div');
            div.classList.add('history-item');
            div.setAttribute('data-index', index);
            div.innerHTML = `
                <div class="history-item-expr">${item.expression} =</div>
                <div class="history-item-result">${item.result}</div>
            `;
            
            // 기록 아이템 클릭 시 가져오기
            div.addEventListener('click', () => {
                // 콤마 제거하고 실수로 파싱 가능한 문자열로 변환하여 대입
                const cleanResult = item.result.replace(/,/g, '');
                this.currOperand = cleanResult;
                this.prevOperand = '';
                this.operation = undefined;
                this.shouldResetScreen = true;
                this.updateDisplay();
                
                // 모바일 환경 등에서 기록 선택 후 패널 닫기 효과
                document.getElementById('historyPanel').classList.remove('active');
            });
            
            this.historyListElement.appendChild(div);
        });
    }
}

// --- DOM 이벤트 바인딩 ---
document.addEventListener('DOMContentLoaded', () => {
    const prevOperandElement = document.getElementById('prevOperand');
    const currOperandElement = document.getElementById('currOperand');
    const historyListElement = document.getElementById('historyList');
    
    const calculator = new Calculator(prevOperandElement, currOperandElement, historyListElement);

    // 숫자 버튼 바인딩
    document.querySelectorAll('.btn-number').forEach(button => {
        button.addEventListener('click', () => {
            calculator.appendNumber(button.innerText);
            calculator.updateDisplay();
        });
    });

    // 연산자 버튼 바인딩
    document.querySelectorAll('.btn-operator').forEach(button => {
        button.addEventListener('click', () => {
            calculator.chooseOperation(button.getAttribute('data-operator'));
            calculator.updateDisplay();
        });
    });

    // 특수/동작 버튼 바인딩
    document.querySelectorAll('.action-btn').forEach(button => {
        button.addEventListener('click', () => {
            const action = button.getAttribute('data-action');
            if (!action) return;

            switch (action) {
                case 'all-clear':
                    calculator.clear();
                    calculator.updateDisplay();
                    break;
                case 'backspace':
                    calculator.delete();
                    calculator.updateDisplay();
                    break;
                case 'calculate':
                    calculator.compute();
                    calculator.updateDisplay();
                    break;
                case 'square':
                case 'sqrt':
                case 'percent':
                case 'sign':
                    calculator.applyInstantOperation(action);
                    calculator.updateDisplay();
                    break;
            }
        });
    });

    // 기록 관리 버튼 바인딩
    const historyPanel = document.getElementById('historyPanel');
    const toggleHistoryBtn = document.getElementById('toggleHistoryBtn');
    const closeHistoryBtn = document.getElementById('closeHistoryBtn');
    const clearHistoryBtn = document.getElementById('clearHistoryBtn');

    toggleHistoryBtn.addEventListener('click', () => {
        historyPanel.classList.toggle('active');
    });

    closeHistoryBtn.addEventListener('click', () => {
        historyPanel.classList.remove('active');
    });

    clearHistoryBtn.addEventListener('click', () => {
        calculator.clearHistory();
    });

    // 키보드 매핑
    document.addEventListener('keydown', event => {
        let key = event.key;
        
        // 숫자 및 소수점
        if ((key >= '0' && key <= '9') || key === '.') {
            calculator.appendNumber(key);
            calculator.updateDisplay();
        }
        // 기본 연산자
        else if (key === '+' || key === '-' || key === '*' || key === '/') {
            calculator.chooseOperation(key);
            calculator.updateDisplay();
        }
        // 등호 / 계산
        else if (key === 'Enter' || key === '=') {
            event.preventDefault(); // 웹 페이지 스크롤 방지 등
            calculator.compute();
            calculator.updateDisplay();
        }
        // 지우기 (Backspace)
        else if (key === 'Backspace') {
            calculator.delete();
            calculator.updateDisplay();
        }
        // 클리어 (Escape 또는 c/C)
        else if (key === 'Escape' || key === 'c' || key === 'C') {
            calculator.clear();
            calculator.updateDisplay();
        }
        // 퍼센트 (%)
        else if (key === '%') {
            calculator.applyInstantOperation('percent');
            calculator.updateDisplay();
        }
    });
});
