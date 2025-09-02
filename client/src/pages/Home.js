import React from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import { useQuery } from 'react-query';
import { eventAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

// Components
import LoadingSpinner from '../components/common/LoadingSpinner';
import EventCard from '../components/events/EventCard';
import Button from '../components/common/Button';

// Icons
import { 
  FaCalendarAlt, 
  FaUsers, 
  FaVideo, 
  FaBrain,
  FaRocket,
  FaShieldAlt,
  FaGlobe,
  FaChartLine
} from 'react-icons/fa';

const HomeContainer = styled.div`
  min-height: 100vh;
`;

const HeroSection = styled.section`
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 120px 0 80px;
  text-align: center;
  position: relative;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><polygon fill="rgba(255,255,255,0.1)" points="0,1000 1000,0 1000,1000"/></svg>');
    background-size: cover;
  }
`;

const HeroContent = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
  position: relative;
  z-index: 2;
`;

const HeroTitle = styled(motion.h1)`
  font-size: 3.5rem;
  font-weight: 700;
  margin-bottom: 1.5rem;
  line-height: 1.2;

  @media (max-width: 768px) {
    font-size: 2.5rem;
  }
`;

const HeroSubtitle = styled(motion.p)`
  font-size: 1.25rem;
  margin-bottom: 2rem;
  opacity: 0.9;
  max-width: 600px;
  margin-left: auto;
  margin-right: auto;
`;

const HeroButtons = styled(motion.div)`
  display: flex;
  gap: 1rem;
  justify-content: center;
  flex-wrap: wrap;
`;

const FeaturesSection = styled.section`
  padding: 80px 0;
  background: #f8fafc;
`;

const FeaturesContainer = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
`;

const SectionTitle = styled.h2`
  text-align: center;
  font-size: 2.5rem;
  font-weight: 700;
  margin-bottom: 3rem;
  color: #1a202c;
`;

const FeaturesGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 2rem;
  margin-bottom: 4rem;
`;

const FeatureCard = styled(motion.div)`
  background: white;
  padding: 2rem;
  border-radius: 12px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
  text-align: center;
  transition: transform 0.3s ease, box-shadow 0.3s ease;

  &:hover {
    transform: translateY(-5px);
    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
  }
`;

const FeatureIcon = styled.div`
  width: 80px;
  height: 80px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 1.5rem;
  font-size: 2rem;
  color: white;
`;

const FeatureTitle = styled.h3`
  font-size: 1.5rem;
  font-weight: 600;
  margin-bottom: 1rem;
  color: #1a202c;
`;

const FeatureDescription = styled.p`
  color: #4a5568;
  line-height: 1.6;
`;

const StatsSection = styled.section`
  padding: 60px 0;
  background: linear-gradient(135deg, #1a202c 0%, #2d3748 100%);
  color: white;
`;

const StatsContainer = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 2rem;
  text-align: center;
`;

const StatItem = styled(motion.div)`
  padding: 1rem;
`;

const StatNumber = styled.div`
  font-size: 3rem;
  font-weight: 700;
  margin-bottom: 0.5rem;
  color: #4ade80;
`;

const StatLabel = styled.div`
  font-size: 1.1rem;
  opacity: 0.8;
`;

const EventsSection = styled.section`
  padding: 80px 0;
  background: white;
`;

const EventsContainer = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
`;

const EventsHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 3rem;
  flex-wrap: wrap;
  gap: 1rem;
`;

const EventsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 2rem;
`;

const CTASection = styled.section`
  padding: 80px 0;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  text-align: center;
`;

const CTAContainer = styled.div`
  max-width: 800px;
  margin: 0 auto;
  padding: 0 20px;
`;

const CTATitle = styled.h2`
  font-size: 2.5rem;
  font-weight: 700;
  margin-bottom: 1.5rem;
`;

const CTADescription = styled.p`
  font-size: 1.2rem;
  margin-bottom: 2rem;
  opacity: 0.9;
`;

const Home = () => {
  const { user, isAuthenticated } = useAuth();

  // Fetch featured events
  const { data: featuredEvents, isLoading: eventsLoading } = useQuery(
    'featuredEvents',
    () => eventAPI.getFeaturedEvents(6),
    {
      staleTime: 5 * 60 * 1000, // 5 minutes
    }
  );

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5
      }
    }
  };

  const features = [
    {
      icon: <FaVideo />,
      title: 'Live Sessions',
      description: 'High-quality video streaming with interactive features for engaging virtual events.'
    },
    {
      icon: <FaBrain />,
      title: 'AI Networking',
      description: 'Intelligent matching algorithm to connect attendees based on interests and goals.'
    },
    {
      icon: <FaUsers />,
      title: 'Real-time Chat',
      description: 'Live chat, Q&A, and networking features to keep participants engaged.'
    },
    {
      icon: <FaRocket />,
      title: 'Scalable Platform',
      description: 'Built to handle thousands of concurrent users with optimal performance.'
    },
    {
      icon: <FaShieldAlt />,
      title: 'Secure & Private',
      description: 'Enterprise-grade security with privacy controls and data protection.'
    },
    {
      icon: <FaChartLine />,
      title: 'Analytics & Insights',
      description: 'Comprehensive analytics to measure engagement and optimize your events.'
    }
  ];

  const stats = [
    { number: '500+', label: 'Active Users' },
    { number: '35%', label: 'Reduced Latency' },
    { number: '1000+', label: 'Events Hosted' },
    { number: '24/7', label: 'Support Available' }
  ];

  return (
    <HomeContainer>
      {/* Hero Section */}
      <HeroSection>
        <HeroContent>
          <HeroTitle
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            Virtual Event Platform
            <br />
            <span style={{ color: '#4ade80' }}>Powered by AI</span>
          </HeroTitle>
          
          <HeroSubtitle
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            Create immersive virtual events with AI-powered networking, live sessions, 
            and real-time engagement. Connect 500+ users seamlessly with 35% reduced latency.
          </HeroSubtitle>
          
          <HeroButtons
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            {isAuthenticated ? (
              <Button as={Link} to="/dashboard" size="large" variant="primary">
                Go to Dashboard
              </Button>
            ) : (
              <>
                <Button as={Link} to="/register" size="large" variant="primary">
                  Get Started Free
                </Button>
                <Button as={Link} to="/login" size="large" variant="secondary">
                  Sign In
                </Button>
              </>
            )}
          </HeroButtons>
        </HeroContent>
      </HeroSection>

      {/* Features Section */}
      <FeaturesSection>
        <FeaturesContainer>
          <SectionTitle>Why Choose Our Platform?</SectionTitle>
          <FeaturesGrid
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            {features.map((feature, index) => (
              <FeatureCard key={index} variants={itemVariants}>
                <FeatureIcon>{feature.icon}</FeatureIcon>
                <FeatureTitle>{feature.title}</FeatureTitle>
                <FeatureDescription>{feature.description}</FeatureDescription>
              </FeatureCard>
            ))}
          </FeaturesGrid>
        </FeaturesContainer>
      </FeaturesSection>

      {/* Stats Section */}
      <StatsSection>
        <StatsContainer>
          <StatsGrid
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            {stats.map((stat, index) => (
              <StatItem key={index} variants={itemVariants}>
                <StatNumber>{stat.number}</StatNumber>
                <StatLabel>{stat.label}</StatLabel>
              </StatItem>
            ))}
          </StatsGrid>
        </StatsContainer>
      </StatsSection>

      {/* Featured Events Section */}
      <EventsSection>
        <EventsContainer>
          <EventsHeader>
            <SectionTitle>Featured Events</SectionTitle>
            <Button as={Link} to="/events" variant="outline">
              View All Events
            </Button>
          </EventsHeader>
          
          {eventsLoading ? (
            <LoadingSpinner />
          ) : (
            <EventsGrid>
              {featuredEvents?.data?.slice(0, 6).map((event) => (
                <EventCard key={event._id} event={event} />
              ))}
            </EventsGrid>
          )}
        </EventsContainer>
      </EventsSection>

      {/* CTA Section */}
      <CTASection>
        <CTAContainer>
          <CTATitle>Ready to Host Your Virtual Event?</CTATitle>
          <CTADescription>
            Join thousands of organizers who trust our platform for their virtual events. 
            Start creating engaging experiences today.
          </CTADescription>
          <HeroButtons>
            {isAuthenticated ? (
              <Button as={Link} to="/dashboard" size="large" variant="secondary">
                Create Event
              </Button>
            ) : (
              <Button as={Link} to="/register" size="large" variant="secondary">
                Start Free Trial
              </Button>
            )}
          </HeroButtons>
        </CTAContainer>
      </CTASection>
    </HomeContainer>
  );
};

export default Home;
