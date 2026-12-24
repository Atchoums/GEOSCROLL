import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import {
  calculateQuizXP,
  GENERAL_QUIZ_QUESTION_COUNT,
  selectRandomQuestions
} from '../js/quiz.js';

const topics = JSON.parse(await readFile(new URL('../sujets.json', import.meta.url), 'utf8'));

test('sélectionne exactement cinq questions sans doublon du catalogue existant', () => {
  const selected = selectRandomQuestions(topics);
  const existingQuestions = new Set(topics.flatMap(topic => topic.quiz));

  assert.equal(GENERAL_QUIZ_QUESTION_COUNT, 5);
  assert.equal(selected.length, 5);
  assert.equal(new Set(selected).size, 5);
  assert.ok(selected.every(question => existingQuestions.has(question)));
});

test('mélange la banque avant de sélectionner les questions', () => {
  const questions = Array.from({ length: 7 }, (_, index) => ({
    question: `Question ${index}`
  }));
  const selected = selectRandomQuestions([{ quiz: questions }], () => 0);

  assert.deepEqual(selected.map(question => question.question), [
    'Question 1',
    'Question 2',
    'Question 3',
    'Question 4',
    'Question 5'
  ]);
});

test('permet de retrouver une question lors d’un quiz ultérieur', () => {
  const bank = [{ quiz: Array.from({ length: 5 }, (_, index) => ({ question: index })) }];
  const selectedFirstTime = selectRandomQuestions(bank, () => 0);
  const selectedAgain = selectRandomQuestions(bank, () => 0);

  assert.deepEqual(selectedAgain, selectedFirstTime);
});

test('attribue 10 XP par bonne réponse et 15 XP de bonus parfait, sans bonus de lecture', () => {
  assert.equal(calculateQuizXP(3, 5), 30);
  assert.equal(calculateQuizXP(5, 5), 65);
  assert.equal(calculateQuizXP(0, 5), 0);
});
