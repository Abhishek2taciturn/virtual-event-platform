import React from 'react';
import styled, { keyframes } from 'styled-components';

const spin = keyframes`
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
`;

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
`;

const bounce = keyframes`
  0%, 80%, 100% { 
    transform: scale(0);
  } 
  40% { 
    transform: scale(1.0);
  }
`;

const LoadingContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  min-height: ${props => props.fullHeight ? '100vh' : '200px'};
`;

const Spinner = styled.div`
  width: ${props => props.size || '40px'};
  height: ${props => props.size || '40px'};
  border: 3px solid #e2e8f0;
  border-top: 3px solid #667eea;
  border-radius: 50%;
  animation: ${spin} 1s linear infinite;
  margin-bottom: ${props => props.showText ? '1rem' : '0'};
`;

const DotsContainer = styled.div`
  display: flex;
  gap: 0.5rem;
  margin-bottom: ${props => props.showText ? '1rem' : '0'};
`;

const Dot = styled.div`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: #667eea;
  animation: ${bounce} 1.4s ease-in-out infinite both;
  
  &:nth-child(1) { animation-delay: -0.32s; }
  &:nth-child(2) { animation-delay: -0.16s; }
`;

const PulseSpinner = styled.div`
  width: ${props => props.size || '40px'};
  height: ${props => props.size || '40px'};
  border-radius: 50%;
  background-color: #667eea;
  animation: ${pulse} 1.5s ease-in-out infinite;
  margin-bottom: ${props => props.showText ? '1rem' : '0'};
`;

const LoadingText = styled.p`
  color: #4a5568;
  font-size: 0.875rem;
  margin: 0;
  text-align: center;
`;

const LoadingSpinner = ({ 
  type = 'spinner', 
  size = '40px', 
  text = 'Loading...', 
  fullHeight = false,
  showText = true 
}) => {
  const renderSpinner = () => {
    switch (type) {
      case 'dots':
        return (
          <DotsContainer showText={showText}>
            <Dot />
            <Dot />
            <Dot />
          </DotsContainer>
        );
      case 'pulse':
        return <PulseSpinner size={size} showText={showText} />;
      case 'spinner':
      default:
        return <Spinner size={size} showText={showText} />;
    }
  };

  return (
    <LoadingContainer fullHeight={fullHeight}>
      {renderSpinner()}
      {showText && text && <LoadingText>{text}</LoadingText>}
    </LoadingContainer>
  );
};

export default LoadingSpinner;
