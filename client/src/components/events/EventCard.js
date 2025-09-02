import React from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import { format, isFuture, isToday } from 'date-fns';

// Icons
import { 
  FaCalendarAlt, 
  FaUsers, 
  FaMapMarkerAlt, 
  FaClock,
  FaTag,
  FaEye
} from 'react-icons/fa';

const Card = styled(motion.div)`
  background: white;
  border-radius: 16px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
  overflow: hidden;
  transition: all 0.3s ease;
  border: 1px solid #e2e8f0;

  &:hover {
    transform: translateY(-8px);
    box-shadow: 0 20px 25px rgba(0, 0, 0, 0.1);
    border-color: #667eea;
  }
`;

const ImageContainer = styled.div`
  position: relative;
  height: 200px;
  overflow: hidden;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
`;

const EventImage = styled.img`
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;

  ${Card}:hover & {
    transform: scale(1.05);
  }
`;

const EventStatus = styled.div`
  position: absolute;
  top: 1rem;
  right: 1rem;
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;

  ${props => {
    if (props.status === 'live') {
      return `
        background: #f56565;
        color: white;
        animation: pulse 2s infinite;
      `;
    } else if (props.status === 'upcoming') {
      return `
        background: #48bb78;
        color: white;
      `;
    } else if (props.status === 'completed') {
      return `
        background: #718096;
        color: white;
      `;
    }
    return `
      background: #e2e8f0;
      color: #4a5568;
    `;
  }}

  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.7; }
  }
`;

const CardContent = styled.div`
  padding: 1.5rem;
`;

const EventTitle = styled.h3`
  font-size: 1.25rem;
  font-weight: 700;
  color: #1a202c;
  margin: 0 0 0.75rem 0;
  line-height: 1.3;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

const EventDescription = styled.p`
  color: #4a5568;
  font-size: 0.875rem;
  line-height: 1.5;
  margin: 0 0 1rem 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

const EventMeta = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
`;

const MetaItem = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #718096;
  font-size: 0.875rem;
`;

const MetaIcon = styled.span`
  color: #667eea;
  width: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const EventFooter = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 1rem;
  border-top: 1px solid #e2e8f0;
`;

const AttendeeCount = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #718096;
  font-size: 0.875rem;
`;

const CategoryTag = styled.span`
  background: rgba(102, 126, 234, 0.1);
  color: #667eea;
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const EventCard = ({ event }) => {
  const {
    _id,
    title,
    description,
    shortDescription,
    category,
    startDate,
    endDate,
    location,
    currentAttendees,
    maxAttendees,
    status,
    coverImage,
    tags = []
  } = event;

  // Determine event status
  const getEventStatus = () => {
    if (status === 'active') return 'live';
    if (isFuture(new Date(startDate))) return 'upcoming';
    if (isToday(new Date(startDate))) return 'today';
    return 'completed';
  };

  const eventStatus = getEventStatus();

  // Format dates
  const formatDate = (date) => {
    try {
      return format(new Date(date), 'MMM dd, yyyy');
    } catch (error) {
      return 'Date TBD';
    }
  };

  const formatTime = (date) => {
    try {
      return format(new Date(date), 'h:mm a');
    } catch (error) {
      return '';
    }
  };

  // Calculate attendance percentage
  const attendancePercentage = maxAttendees > 0 
    ? Math.round((currentAttendees / maxAttendees) * 100)
    : 0;

  // Get first few tags
  const displayTags = tags.slice(0, 3);

  return (
    <Card
      whileHover={{ y: -8 }}
      transition={{ duration: 0.3 }}
    >
      <ImageContainer>
        {coverImage ? (
          <EventImage src={coverImage} alt={title} />
        ) : (
          <div style={{ 
            width: '100%', 
            height: '100%', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            color: 'white',
            fontSize: '2rem',
            fontWeight: 'bold'
          }}>
            {title.charAt(0).toUpperCase()}
          </div>
        )}
        <EventStatus status={eventStatus}>
          {eventStatus === 'live' && '🔴 Live'}
          {eventStatus === 'upcoming' && '⏰ Upcoming'}
          {eventStatus === 'today' && '📅 Today'}
          {eventStatus === 'completed' && '✅ Completed'}
        </EventStatus>
      </ImageContainer>

      <CardContent>
        <CategoryTag>{category}</CategoryTag>
        
        <EventTitle>{title}</EventTitle>
        
        <EventDescription>
          {shortDescription || description}
        </EventDescription>

        <EventMeta>
          <MetaItem>
            <MetaIcon>
              <FaCalendarAlt />
            </MetaIcon>
            {formatDate(startDate)}
          </MetaItem>

          <MetaItem>
            <MetaIcon>
              <FaClock />
            </MetaIcon>
            {formatTime(startDate)} - {formatTime(endDate)}
          </MetaItem>

          <MetaItem>
            <MetaIcon>
              <FaMapMarkerAlt />
            </MetaIcon>
            {location || 'Virtual Event'}
          </MetaItem>

          <MetaItem>
            <MetaIcon>
              <FaUsers />
            </MetaIcon>
            {currentAttendees} / {maxAttendees} attendees
            {maxAttendees > 0 && (
              <span style={{ marginLeft: '0.5rem', color: '#48bb78' }}>
                ({attendancePercentage}% full)
              </span>
            )}
          </MetaItem>

          {displayTags.length > 0 && (
            <MetaItem>
              <MetaIcon>
                <FaTag />
              </MetaIcon>
              <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                {displayTags.map((tag, index) => (
                  <span
                    key={index}
                    style={{
                      background: '#f7fafc',
                      color: '#4a5568',
                      padding: '0.125rem 0.5rem',
                      borderRadius: '12px',
                      fontSize: '0.75rem'
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </MetaItem>
          )}
        </EventMeta>

        <EventFooter>
          <AttendeeCount>
            <FaEye />
            {Math.floor(Math.random() * 100) + 50} views
          </AttendeeCount>

          <Link 
            to={`/events/${_id}`}
            style={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              padding: '0.5rem 1rem',
              borderRadius: '8px',
              textDecoration: 'none',
              fontSize: '0.875rem',
              fontWeight: '600',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 8px 15px rgba(102, 126, 234, 0.35)';
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = 'none';
            }}
          >
            View Details
          </Link>
        </EventFooter>
      </CardContent>
    </Card>
  );
};

export default EventCard;
