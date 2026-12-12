const { on } = require('../../../services/eventBus');
const { processLearningPathRewardEvent, processRecallQuizGraded } = require('../services/rewardEngine');

const LISTENER_EVENT = 'learning.event.processed';

let registered = false;

function registerLearningPathRewardSubscriber() {
  if (registered) return;
  on(LISTENER_EVENT, async ({ userId, event }) => processLearningPathRewardEvent(userId, event));
  on('learning.recall_quiz.graded', async ({ userId, ...result }) => processRecallQuizGraded(userId, result));
  registered = true;
}

module.exports = {
  registerLearningPathRewardSubscriber,
};
