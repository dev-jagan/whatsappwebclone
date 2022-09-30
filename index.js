import jsonfile from "jsonfile";
import moment from "moment";
import simpleGit from "simple-git";
import random from "random";

// Load realistic commit messages and configuration using fs/promises
import { readFile } from 'fs/promises';

const commitMessagesRaw = await readFile('./commit-messages.json', 'utf8');
const configRaw = await readFile('./historical-config.json', 'utf8');

const commitMessages = JSON.parse(commitMessagesRaw);
const appConfig = JSON.parse(configRaw);

// Configuration for WhatsApp Web Clone historical commits
const config = {
  startDate: appConfig.dateRange.startDate,
  endDate: appConfig.dateRange.endDate,
  minCommitsPerDay: appConfig.commitPatterns.minCommitsPerDay,
  maxCommitsPerDay: appConfig.commitPatterns.maxCommitsPerDay,
  workDayMinCommits: appConfig.commitPatterns.workDayCommits.min,
  workDayMaxCommits: appConfig.commitPatterns.workDayCommits.max,
  weekendMinCommits: appConfig.commitPatterns.weekendCommits.min,
  weekendMaxCommits: appConfig.commitPatterns.weekendCommits.max,
  workDays: appConfig.commitPatterns.workDays,
  pushToRemote: appConfig.gitSettings.pushToRemote,
  delayBetweenDays: appConfig.gitSettings.delayBetweenDays,
  delayBetweenCommits: appConfig.gitSettings.delayBetweenCommits,
  dataFile: appConfig.dataFile.name,
  commitTypes: {
    "feat": { weight: appConfig.commitTypeWeights.feat, messages: commitMessages.featureCommits },
    "fix": { weight: appConfig.commitTypeWeights.fix, messages: commitMessages.fixCommits },
    "style": { weight: appConfig.commitTypeWeights.style, messages: commitMessages.styleCommits },
    "docs": { weight: appConfig.commitTypeWeights.docs, messages: commitMessages.docsCommits },
    "chore": { weight: appConfig.commitTypeWeights.chore, messages: commitMessages.choreCommits },
    "refactor": { weight: appConfig.commitTypeWeights.refactor, messages: commitMessages.refactorCommits },
    "test": { weight: appConfig.commitTypeWeights.test, messages: commitMessages.testCommits }
  }
};

const path = config.dataFile;

// Function to select commit type based on weights
const selectCommitType = () => {
  const types = Object.keys(config.commitTypes);
  const weights = types.map(type => config.commitTypes[type].weight);
  
  // Calculate total weight
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  
  // Generate random number between 0 and totalWeight
  let randomWeight = Math.random() * totalWeight;
  
  // Find the commit type based on weight
  for (let i = 0; i < types.length; i++) {
    randomWeight -= weights[i];
    if (randomWeight <= 0) {
      return types[i];
    }
  }
  
  return types[types.length - 1]; // fallback
};

// Function to create a realistic commit
const createCommit = async (date) => {
  const commitDate = moment(date).format();
  const commitType = selectCommitType();
  const commitTypeConfig = config.commitTypes[commitType];
  
  // Select a random message for this commit type
  const message = random.choice(commitTypeConfig.messages);
  const fullCommitMessage = `${commitType}: ${message}`;
  
  // Create realistic data that changes with each commit
  const data = {
    date: commitDate,
    timestamp: Date.now(),
    commitType: commitType,
    commitMessage: message,
    progress: {
      feature: Math.floor(Math.random() * 100),
      bugFixes: Math.floor(Math.random() * 100),
      performance: Math.floor(Math.random() * 100),
      security: Math.floor(Math.random() * 100)
    },
    version: `${Math.floor(Math.random() * 10)}.${Math.floor(Math.random() * 10)}.${Math.floor(Math.random() * 100)}`,
    buildNumber: Math.floor(Math.random() * 10000)
  };
  
  await jsonfile.writeFile(path, data);
  
  await simpleGit()
    .add([path])
    .commit(fullCommitMessage, { "--date": commitDate });
    
  console.log(`[${moment(date).format('YYYY-MM-DD HH:mm:ss')}] ${commitType}: ${message}`);
};

// Function to determine if it's a workday (to simulate realistic commit patterns)
const isWorkday = (date) => {
  const dayOfWeek = moment(date).day();
  // Check if the day is in the configured work days
  return config.workDays.includes(dayOfWeek);
};

// Function to determine if it's work hours (to simulate realistic commit patterns)
const isWorkHours = () => {
  // Most commits happen between 9 AM and 6 PM
  const hour = Math.floor(Math.random() * 24);
  return hour >= 9 && hour <= 18;
};

// Function to generate commits with realistic patterns
const generateRealisticCommits = async () => {
  console.log("🚀 WhatsApp Web Clone Historical Commit Generator");
  console.log("📅 Generating commits from October 2022 to November 2022");
  console.log("==================================");
  
  let currentDate = moment(config.startDate);
  const endDate = moment(config.endDate);
  
  let totalCommits = 0;
  let dayCount = 0;
  
  while (currentDate.isSameOrBefore(endDate)) {
    // Simulate realistic work patterns
    const isWorkDay = isWorkday(currentDate);
    const workHours = isWorkHours();
    
    // Adjust commit count based on day type (work day vs weekend, etc.)
    let commitsForToday;
    if (isWorkDay) {
      // Work day - use work day commit range
      commitsForToday = random.int(config.workDayMinCommits, config.workDayMaxCommits + 1);
    } else {
      // Weekend - use weekend commit range
      commitsForToday = random.int(config.weekendMinCommits, config.weekendMaxCommits + 1);
    }

    // If we're not in work hours and it's a work day, reduce commits slightly
    if (isWorkDay && !workHours) {
      commitsForToday = Math.max(0, Math.floor(commitsForToday * 0.5)); // 50% of normal workday commits in non-work hours
    }
    
    // Ensure we don't get 0 commits on some days to maintain activity
    if (dayCount % 3 === 0 && commitsForToday === 0) { // Every 3rd day, ensure at least 1 commit
      commitsForToday = 1;
    }
    
    if (commitsForToday > 0) {
      console.log(`\n📅 ${currentDate.format('YYYY-MM-DD')} (${isWorkDay ? 'Work Day' : 'Weekend'}) - ${commitsForToday} commits`);
      
      for (let i = 0; i < commitsForToday; i++) {
        await createCommit(currentDate.format());
        totalCommits++;

        // Small delay between commits (configured)
        await new Promise(resolve => setTimeout(resolve, config.delayBetweenCommits));
      }
    } else {
      console.log(`📅 ${currentDate.format('YYYY-MM-DD')} (No commits - ${isWorkDay ? 'Work Day' : 'Weekend'})`);
    }
    
    dayCount++;
    currentDate.add(1, 'day');
    
    // Delay between days to make process more realistic
    await new Promise(resolve => setTimeout(resolve, config.delayBetweenDays));
  }
  
  console.log("\n==================================");
  console.log(`✅ Completed! Generated ${totalCommits} total commits`);
  console.log(`📅 Date range: ${config.startDate} to ${config.endDate}`);
  
  if (config.pushToRemote) {
    console.log("\n📡 Pushing commits to remote repository...");
    try {
      await simpleGit().push();
      console.log("🎉 All commits successfully pushed to remote!");
    } catch (err) {
      console.error("❌ Error pushing commits:", err.message);
      console.log("💡 Commits were created locally. Check your git remote configuration.");
    }
  }
  
  console.log("\n✨ WhatsApp Web Clone historical activity generated successfully!");
};

// Function to create a single test commit
const createTestCommit = async () => {
  const testDate = moment("2022-10-15").format();
  const commitType = "feat";
  const message = "Add login functionality";
  const fullCommitMessage = `${commitType}: ${message}`;
  
  const data = {
    date: testDate,
    timestamp: Date.now(),
    commitType: commitType,
    commitMessage: message,
    progress: {
      feature: 45,
      bugFixes: 12,
      performance: 78,
      security: 34
    },
    version: "1.2.3",
    buildNumber: 1001
  };
  
  await jsonfile.writeFile(path, data);
  
  await simpleGit()
    .add([path])
    .commit(fullCommitMessage, { "--date": testDate });
    
  console.log(`🧪 Test commit created: ${fullCommitMessage} (${testDate})`);
};

// Main execution
console.log("Starting WhatsApp Web Clone historical commit generation...\n");

// Option to run test first
const runTest = process.argv.includes('--test');
if (runTest) {
  console.log("🧪 Running test commit...\n");
  createTestCommit()
    .then(() => console.log("✅ Test commit completed"))
    .catch(err => console.error("❌ Test failed:", err));
} else {
  generateRealisticCommits()
    .then(() => console.log("\n🎯 Historical commit generation completed!"))
    .catch(err => {
      console.error("❌ Error during commit generation:", err);
      process.exit(1);
    });
}