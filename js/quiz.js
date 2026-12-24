export const GENERAL_QUIZ_QUESTION_COUNT = 5;

export function selectRandomQuestions(topics, random = Math.random) {
  const questions = topics.flatMap(topic => topic.quiz || []);
  if (questions.length < GENERAL_QUIZ_QUESTION_COUNT) {
    throw new Error(`Le quiz nécessite au moins ${GENERAL_QUIZ_QUESTION_COUNT} questions.`);
  }

  for (let i = questions.length - 1; i > 0; i--) {
    const swapIndex = Math.floor(random() * (i + 1));
    [questions[i], questions[swapIndex]] = [questions[swapIndex], questions[i]];
  }

  return questions.slice(0, GENERAL_QUIZ_QUESTION_COUNT);
}

export function calculateQuizXP(score, total) {
  return score * 10 + (score === total ? 15 : 0);
}
