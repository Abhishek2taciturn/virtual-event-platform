const OpenAI = require('openai');
const natural = require('natural');
const compromise = require('compromise');
const User = require('../models/User');
const Event = require('../models/Event');

class AINetworkingService {
  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
    
    this.tokenizer = new natural.WordTokenizer();
    this.tfidf = new natural.TfIdf();
  }

  /**
   * Generate AI-powered networking matches for a user
   */
  async generateNetworkingMatches(userId, eventId, limit = 5) {
    try {
      const user = await User.findById(userId);
      const event = await Event.findById(eventId);
      
      if (!user || !event) {
        throw new Error('User or event not found');
      }

      // Get potential matches from the same event
      const potentialMatches = await this.getPotentialMatches(user, event, limit * 3);
      
      // Calculate match scores using multiple algorithms
      const scoredMatches = await this.calculateMatchScores(user, potentialMatches, event);
      
      // Use AI to enhance and rank matches
      const aiEnhancedMatches = await this.enhanceMatchesWithAI(user, scoredMatches, event);
      
      // Return top matches
      return aiEnhancedMatches.slice(0, limit);
      
    } catch (error) {
      console.error('Error generating networking matches:', error);
      throw error;
    }
  }

  /**
   * Get potential matches based on basic criteria
   */
  async getPotentialMatches(user, event, limit) {
    const query = {
      _id: { $ne: user._id },
      isActive: true,
      'eventPreferences.categories': { $in: event.category ? [event.category] : [] }
    };

    // Add location-based filtering if available
    if (user.location && event.aiNetworking.matchingPreferences.maxDistance < 1000) {
      // This would integrate with a geolocation service
      // For now, we'll use basic text matching
    }

    const potentialMatches = await User.find(query)
      .select('firstName lastName bio company jobTitle location interests skills networkingProfile')
      .limit(limit);

    return potentialMatches;
  }

  /**
   * Calculate match scores using multiple algorithms
   */
  async calculateMatchScores(user, potentialMatches, event) {
    const scoredMatches = [];

    for (const match of potentialMatches) {
      let totalScore = 0;
      let scoreBreakdown = {};

      // Interest-based scoring (40% weight)
      const interestScore = this.calculateInterestScore(user.interests, match.interests);
      scoreBreakdown.interests = interestScore;
      totalScore += interestScore * 0.4;

      // Skill-based scoring (25% weight)
      const skillScore = this.calculateSkillScore(user.skills, match.skills);
      scoreBreakdown.skills = skillScore;
      totalScore += skillScore * 0.25;

      // Company/industry scoring (20% weight)
      const companyScore = this.calculateCompanyScore(user.company, match.company);
      scoreBreakdown.company = companyScore;
      totalScore += companyScore * 0.2;

      // Networking goals alignment (15% weight)
      const goalsScore = this.calculateGoalsScore(user.networkingProfile, match.networkingProfile);
      scoreBreakdown.goals = goalsScore;
      totalScore += goalsScore * 0.15;

      scoredMatches.push({
        user: match,
        totalScore: Math.round(totalScore * 100) / 100,
        scoreBreakdown,
        matchReason: this.generateMatchReason(scoreBreakdown)
      });
    }

    // Sort by total score
    return scoredMatches.sort((a, b) => b.totalScore - a.totalScore);
  }

  /**
   * Calculate interest similarity score
   */
  calculateInterestScore(userInterests, matchInterests) {
    if (!userInterests || !matchInterests || userInterests.length === 0 || matchInterests.length === 0) {
      return 0;
    }

    const userInterestSet = new Set(userInterests.map(i => i.toLowerCase()));
    const matchInterestSet = new Set(matchInterests.map(i => i.toLowerCase()));
    
    const intersection = new Set([...userInterestSet].filter(x => matchInterestSet.has(x)));
    const union = new Set([...userInterestSet, ...matchInterestSet]);
    
    return intersection.size / union.size;
  }

  /**
   * Calculate skill complementarity score
   */
  calculateSkillScore(userSkills, matchSkills) {
    if (!userSkills || !matchSkills || userSkills.length === 0 || matchSkills.length === 0) {
      return 0;
    }

    const userSkillSet = new Set(userSkills.map(s => s.toLowerCase()));
    const matchSkillSet = new Set(matchSkills.map(s => s.toLowerCase()));
    
    // Skills that complement each other (different skills)
    const complementary = new Set([...userSkillSet].filter(x => !matchSkillSet.has(x)));
    const shared = new Set([...userSkillSet].filter(x => matchSkillSet.has(x)));
    
    // Balance between complementary and shared skills
    const complementaryScore = complementary.size / Math.max(userSkillSet.size, matchSkillSet.size);
    const sharedScore = shared.size / Math.max(userSkillSet.size, matchSkillSet.size);
    
    return (complementaryScore * 0.6) + (sharedScore * 0.4);
  }

  /**
   * Calculate company/industry similarity score
   */
  calculateCompanyScore(userCompany, matchCompany) {
    if (!userCompany || !matchCompany) return 0;
    
    const userCompanyLower = userCompany.toLowerCase();
    const matchCompanyLower = matchCompany.toLowerCase();
    
    // Exact match
    if (userCompanyLower === matchCompanyLower) return 1;
    
    // Check for industry similarity using NLP
    const userDoc = compromise(userCompany);
    const matchDoc = compromise(matchCompany);
    
    // Extract industry keywords
    const userIndustries = this.extractIndustries(userDoc);
    const matchIndustries = this.extractIndustries(matchDoc);
    
    if (userIndustries.length === 0 || matchIndustries.length === 0) return 0;
    
    const intersection = userIndustries.filter(i => matchIndustries.includes(i));
    return intersection.length / Math.max(userIndustries.length, matchIndustries.length);
  }

  /**
   * Calculate networking goals alignment score
   */
  calculateGoalsScore(userProfile, matchProfile) {
    if (!userProfile || !matchProfile) return 0;
    
    let score = 0;
    let totalChecks = 0;
    
    // Check if users are looking for what the other can offer
    if (userProfile.lookingFor && matchProfile.canOffer) {
      const lookingForSet = new Set(userProfile.lookingFor.map(l => l.toLowerCase()));
      const canOfferSet = new Set(matchProfile.canOffer.map(c => c.toLowerCase()));
      
      const intersection = new Set([...lookingForSet].filter(x => canOfferSet.has(x)));
      score += intersection.size / lookingForSet.size;
      totalChecks++;
    }
    
    if (matchProfile.lookingFor && userProfile.canOffer) {
      const lookingForSet = new Set(matchProfile.lookingFor.map(l => l.toLowerCase()));
      const canOfferSet = new Set(userProfile.canOffer.map(c => c.toLowerCase()));
      
      const intersection = new Set([...lookingForSet].filter(x => canOfferSet.has(x)));
      score += intersection.size / lookingForSet.size;
      totalChecks++;
    }
    
    // Check preferred meeting types
    if (userProfile.preferredMeetingTypes && matchProfile.preferredMeetingTypes) {
      const userTypes = new Set(userProfile.preferredMeetingTypes.map(t => t.toLowerCase()));
      const matchTypes = new Set(matchProfile.preferredMeetingTypes.map(t => t.toLowerCase()));
      
      const intersection = new Set([...userTypes].filter(x => matchTypes.has(x)));
      score += intersection.size / Math.max(userTypes.size, matchTypes.size);
      totalChecks++;
    }
    
    return totalChecks > 0 ? score / totalChecks : 0;
  }

  /**
   * Extract industry keywords from company text
   */
  extractIndustries(doc) {
    const industries = [];
    
    // Extract organizations, places, and other relevant entities
    const orgs = doc.organizations().out('array');
    const places = doc.places().out('array');
    const topics = doc.topics().out('array');
    
    industries.push(...orgs, ...places, ...topics);
    
    return industries.map(i => i.toLowerCase());
  }

  /**
   * Generate human-readable match reason
   */
  generateMatchReason(scoreBreakdown) {
    const reasons = [];
    
    if (scoreBreakdown.interests > 0.7) {
      reasons.push('Shared interests');
    }
    if (scoreBreakdown.skills > 0.6) {
      reasons.push('Complementary skills');
    }
    if (scoreBreakdown.company > 0.8) {
      reasons.push('Similar industry');
    }
    if (scoreBreakdown.goals > 0.7) {
      reasons.push('Aligned networking goals');
    }
    
    if (reasons.length === 0) {
      return 'Potential networking opportunity';
    }
    
    return reasons.join(', ');
  }

  /**
   * Enhance matches using OpenAI for better insights
   */
  async enhanceMatchesWithAI(user, scoredMatches, event) {
    try {
      const topMatches = scoredMatches.slice(0, 3);
      
      for (const match of topMatches) {
        const aiInsight = await this.generateAIInsight(user, match.user, event);
        match.aiInsight = aiInsight;
        
        // Adjust score based on AI insight
        if (aiInsight.sentiment === 'positive') {
          match.totalScore = Math.min(1, match.totalScore + 0.1);
        }
      }
      
      // Re-sort based on updated scores
      return topMatches.sort((a, b) => b.totalScore - a.totalScore);
      
    } catch (error) {
      console.error('Error enhancing matches with AI:', error);
      // Return original matches if AI enhancement fails
      return scoredMatches;
    }
  }

  /**
   * Generate AI insight for a match
   */
  async generateAIInsight(user, match, event) {
    try {
      const prompt = `Analyze this potential networking match for a virtual event:

User: ${user.firstName} ${user.lastName} - ${user.jobTitle} at ${user.company}
Interests: ${user.interests?.join(', ') || 'Not specified'}
Skills: ${user.skills?.join(', ') || 'Not specified'}

Potential Match: ${match.firstName} ${match.lastName} - ${match.jobTitle} at ${match.company}
Interests: ${match.interests?.join(', ') || 'Not specified'}
Skills: ${match.skills?.join(', ') || 'Not specified'}

Event: ${event.title} - ${event.category}

Provide a brief (2-3 sentences) insight about why this could be a good networking opportunity. Focus on mutual benefits and potential collaboration areas.`;

      const completion = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 150,
        temperature: 0.7
      });

      return {
        insight: completion.choices[0].message.content,
        sentiment: this.analyzeSentiment(completion.choices[0].message.content),
        timestamp: new Date()
      };
      
    } catch (error) {
      console.error('Error generating AI insight:', error);
      return {
        insight: 'AI insight unavailable',
        sentiment: 'neutral',
        timestamp: new Date()
      };
    }
  }

  /**
   * Analyze sentiment of AI-generated text
   */
  analyzeSentiment(text) {
    const positiveWords = ['great', 'excellent', 'perfect', 'good', 'beneficial', 'valuable', 'promising'];
    const negativeWords = ['poor', 'bad', 'unfortunate', 'disappointing', 'risky', 'concerning'];
    
    const textLower = text.toLowerCase();
    let positiveCount = 0;
    let negativeCount = 0;
    
    positiveWords.forEach(word => {
      if (textLower.includes(word)) positiveCount++;
    });
    
    negativeWords.forEach(word => {
      if (textLower.includes(word)) negativeCount++;
    });
    
    if (positiveCount > negativeCount) return 'positive';
    if (negativeCount > positiveCount) return 'negative';
    return 'neutral';
  }

  /**
   * Generate personalized networking recommendations
   */
  async generatePersonalizedRecommendations(userId, eventId) {
    try {
      const recommendations = await this.generateNetworkingMatches(userId, eventId, 10);
      
      return {
        topMatches: recommendations.slice(0, 5),
        suggestedActivities: this.generateSuggestedActivities(recommendations),
        networkingTips: this.generateNetworkingTips(recommendations),
        nextSteps: this.generateNextSteps(recommendations)
      };
      
    } catch (error) {
      console.error('Error generating personalized recommendations:', error);
      throw error;
    }
  }

  /**
   * Generate suggested networking activities
   */
  generateSuggestedActivities(matches) {
    const activities = [];
    
    if (matches.some(m => m.scoreBreakdown.interests > 0.8)) {
      activities.push('Join interest-based breakout rooms');
    }
    
    if (matches.some(m => m.scoreBreakdown.skills > 0.7)) {
      activities.push('Participate in skill-sharing workshops');
    }
    
    if (matches.some(m => m.scoreBreakdown.company > 0.9)) {
      activities.push('Attend industry-specific sessions');
    }
    
    activities.push('Schedule 1-on-1 meetings with top matches');
    activities.push('Join networking sessions');
    
    return activities;
  }

  /**
   * Generate networking tips
   */
  generateNetworkingTips(matches) {
    return [
      'Research your matches before connecting',
      'Prepare specific questions about their work',
      'Follow up within 24 hours after the event',
      'Share relevant resources or connections',
      'Be genuine and authentic in your interactions'
    ];
  }

  /**
   * Generate next steps
   */
  generateNextSteps(matches) {
    return [
      'Review match profiles and common interests',
      'Send personalized connection requests',
      'Schedule networking meetings during the event',
      'Prepare talking points based on shared interests',
      'Set reminders for follow-up after the event'
    ];
  }
}

module.exports = new AINetworkingService();
