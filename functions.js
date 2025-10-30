// functions.js

$(document).ready(function () {
    let questions = [];
    let currentIndex = 0;
    let score = 0;
    let answeredQuestions = [];

    console.log(csvData);
    questions = parseCSV(csvData);
    shuffleArray(questions);
    showQuestion();

    // CSVを配列に変換
    function parseCSV(text) {
        const rows = text.trim().split(/\r?\n/);
        const headers = rows.shift().split(',');
        return rows.map(row => {
            console.log(row)
            const columns = parseCSVRow(row);
            const obj = {};
            headers.forEach((h, i) => {
                const value = (columns[i] || '').replace(/^"|"$/g, '').trim();
                obj[h.replace(/"/g, '')] = value;
            });
            return obj;
        });
    }

    // 1行のCSVを正しくパース（カンマやクォート対応）
    function parseCSVRow(row) {
        const matches = row.match(/\s*("(?:[^"]|"")*"|[^,]*)\s*(,|$)/g);
        return matches
            ? matches.map(cell =>
                cell.replace(/(^\s*"|"\s*$)/g, '').replace(/""/g, '"').replace(/,$/, '')
            )
            : [];
    }

    // 配列をシャッフル
    function shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    // 問題を表示
    function showQuestion() {
        if (currentIndex >= questions.length) {
            showSummary();
            return;
        }

        const q = questions[currentIndex];
        // 英文・和文ともに空欄を除外し、整合のとれた配列を再構築
        const allAnswers = [q.B, q.C, q.D, q.E, q.F];
        const allAnswersJP = [q.H, q.I, q.J, q.K, q.L];
        const validAnswers = [];
        const validAnswersJP = [];
        const indexMap = []; // 元のインデックスを保持

        allAnswers.forEach((ans, i) => {
            if (ans && ans.trim() !== '') {
                validAnswers.push(ans);
                validAnswersJP.push(allAnswersJP[i] || '');
                indexMap.push(i + 1); // 元の番号（1〜5）
            }
        });

        const correctAnswersRaw = q.M.split(',').map(n => parseInt(n.trim()));
        // 有効な選択肢に合わせて正解番号を再マップ
        const correctAnswers = indexMap
            .map((origIdx, i) => (correctAnswersRaw.includes(origIdx) ? i + 1 : null))
            .filter(n => n !== null);

        const multiple = correctAnswers.length > 1;
        const inputType = multiple ? 'checkbox' : 'radio';

        let optionIndexes = validAnswers.map((_, i) => i);
        shuffleArray(optionIndexes);

        $('#quiz-area').html(`
            <div class="d-flex justify-content-end mb-2">
                <button id="show-translation" class="btn btn-secondary btn-sm ms-2">問題文翻訳</button>
                <button id="show-answers-translation" class="btn btn-secondary btn-sm ms-2">回答文翻訳</button>
            </div>
            <div class="card">
                <div class="card-header">
                    <div class="question fs-3">${q.A}</div>
                    <div id="question-translation" class="translation d-none"><small class="text-secondary">${q.G}</small></div>
                    
                </div>
                <div class="card-body">
                

                    <div class="options mt-3"></div>
                    

                    <button id="submit-answer" class="btn btn-primary mt-3">回答</button>
                    </div>
                </div>
            </div>
        `);

        const optionsDiv = $('.options');
        optionIndexes.forEach(i => {
            const id = 'opt' + i;
            optionsDiv.append(`
                <div class="form-check option-item">
                    <input class="form-check-input" type="${inputType}" name="answer" id="${id}" value="${i + 1}">
                    <label class="form-check-label" for="${id}">${validAnswers[i]}<small class="translation d-none answers-translation text-secondary">（${validAnswersJP[i]}）</small></label>
                    
                </div>
            `);
        });

        $('#show-translation').click(function () {
            $('#question-translation').toggleClass('d-none');
        });

        $('#show-answers-translation').click(function () {
            $('.answers-translation').toggleClass('d-none');
        });

        $('#submit-answer').click(function () {
            const selected = $('input[name="answer"]:checked')
                .map(function () {
                    return parseInt($(this).val());
                })
                .get();

            const isCorrect = arraysEqual(selected.sort(), correctAnswers.sort());
            showResult(isCorrect, selected, correctAnswers, q, validAnswers);
        });
    }

    // 結果を表示
    function showResult(isCorrect, selected, correctAnswers, q, answers) {
        const resultDiv = $('<div class="result"></div>');
        console.log(isCorrect)
        console.log(selected)
        console.log(correctAnswers)
        console.log(q)
        console.log(answers)

        $('.options').css('pointer-events', 'none');
        if (isCorrect) {
            $('input[name="answer"]:checked').parents('.option-item').addClass('option-success');
            score++;
            resultDiv.addClass('correct').text('正解です！');
        } else {
            $('input[name="answer"]:checked').parents('.option-item').addClass('option-danger');
            resultDiv.addClass('incorrect').html(
                `不正解です。<br>正解: ${correctAnswers.map(i => answers[i - 1]).join(', ')}`
            );
        }

        $('#quiz-area').append(resultDiv);
        $('#submit-answer').prop('disabled', true);

        answeredQuestions.push({
            question: q.A,
            correct: isCorrect,
            selected: selected.map(i => answers[i - 1]),
            correctAnswers: correctAnswers.map(i => answers[i - 1])
        });

        const nextBtn = $('<button class="btn btn-primary mt-3">次の問題へ</button>');
        nextBtn.click(() => {
            currentIndex++;
            showQuestion();
        });

        $('#quiz-area').append(nextBtn);
    }

    // 全問結果を表示
    function showSummary() {
        let html = `<div class="summary"><h2>結果</h2><p>${questions.length}問中${score}問正解でした。</p>`;

        answeredQuestions.forEach((a, i) => {
            html += `<div class="summary-item ${a.correct ? 'correct' : 'incorrect'}">
                <strong>Q${i + 1}: ${a.question}</strong><br>
                あなたの回答: ${a.selected.join(', ')}<br>
                正解: ${a.correctAnswers.join(', ')}
            </div>`;
        });

        html += '</div>';
        $('#quiz-area').html(html);
    }

    // 配列が同じか確認
    function arraysEqual(a, b) {
        return JSON.stringify(a) === JSON.stringify(b);
    }
});