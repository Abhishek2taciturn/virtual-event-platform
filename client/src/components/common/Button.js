import React from 'react';
import styled, { css } from 'styled-components';

const Button = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  font-family: inherit;
  font-weight: 600;
  text-decoration: none;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
  user-select: none;
  position: relative;
  overflow: hidden;

  /* Size variants */
  ${props => props.size === 'small' && css`
    padding: 0.5rem 1rem;
    font-size: 0.875rem;
    min-height: 36px;
  `}

  ${props => props.size === 'medium' && css`
    padding: 0.75rem 1.5rem;
    font-size: 1rem;
    min-height: 44px;
  `}

  ${props => props.size === 'large' && css`
    padding: 1rem 2rem;
    font-size: 1.125rem;
    min-height: 52px;
  `}

  /* Default to medium size */
  ${props => !props.size && css`
    padding: 0.75rem 1.5rem;
    font-size: 1rem;
    min-height: 44px;
  `}

  /* Primary variant */
  ${props => props.variant === 'primary' && css`
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    box-shadow: 0 4px 6px rgba(102, 126, 234, 0.25);

    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 15px rgba(102, 126, 234, 0.35);
    }

    &:active {
      transform: translateY(0);
    }

    &:disabled {
      background: #cbd5e0;
      color: #718096;
      cursor: not-allowed;
      transform: none;
      box-shadow: none;
    }
  `}

  /* Secondary variant */
  ${props => props.variant === 'secondary' && css`
    background: white;
    color: #667eea;
    border: 2px solid #667eea;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);

    &:hover {
      background: #667eea;
      color: white;
      transform: translateY(-2px);
      box-shadow: 0 6px 12px rgba(102, 126, 234, 0.25);
    }

    &:active {
      transform: translateY(0);
    }

    &:disabled {
      background: #f7fafc;
      color: #cbd5e0;
      border-color: #cbd5e0;
      cursor: not-allowed;
      transform: none;
      box-shadow: none;
    }
  `}

  /* Outline variant */
  ${props => props.variant === 'outline' && css`
    background: transparent;
    color: #667eea;
    border: 2px solid #e2e8f0;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);

    &:hover {
      border-color: #667eea;
      background: rgba(102, 126, 234, 0.05);
      transform: translateY(-1px);
      box-shadow: 0 4px 8px rgba(102, 126, 234, 0.15);
    }

    &:active {
      transform: translateY(0);
    }

    &:disabled {
      color: #cbd5e0;
      border-color: #e2e8f0;
      cursor: not-allowed;
      transform: none;
      box-shadow: none;
    }
  `}

  /* Danger variant */
  ${props => props.variant === 'danger' && css`
    background: linear-gradient(135deg, #f56565 0%, #e53e3e 100%);
    color: white;
    box-shadow: 0 4px 6px rgba(245, 101, 101, 0.25);

    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 15px rgba(245, 101, 101, 0.35);
    }

    &:active {
      transform: translateY(0);
    }

    &:disabled {
      background: #cbd5e0;
      color: #718096;
      cursor: not-allowed;
      transform: none;
      box-shadow: none;
    }
  `}

  /* Success variant */
  ${props => props.variant === 'success' && css`
    background: linear-gradient(135deg, #48bb78 0%, #38a169 100%);
    color: white;
    box-shadow: 0 4px 6px rgba(72, 187, 120, 0.25);

    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 15px rgba(72, 187, 120, 0.35);
    }

    &:active {
      transform: translateY(0);
    }

    &:disabled {
      background: #cbd5e0;
      color: #718096;
      cursor: not-allowed;
      transform: none;
      box-shadow: none;
    }
  `}

  /* Ghost variant */
  ${props => props.variant === 'ghost' && css`
    background: transparent;
    color: #4a5568;
    border: none;
    box-shadow: none;

    &:hover {
      background: rgba(0, 0, 0, 0.05);
      color: #2d3748;
    }

    &:active {
      background: rgba(0, 0, 0, 0.1);
    }

    &:disabled {
      color: #cbd5e0;
      cursor: not-allowed;
    }
  `}

  /* Full width */
  ${props => props.fullWidth && css`
    width: 100%;
  `}

  /* Loading state */
  ${props => props.loading && css`
    position: relative;
    color: transparent;

    &::after {
      content: '';
      position: absolute;
      width: 16px;
      height: 16px;
      top: 50%;
      left: 50%;
      margin-left: -8px;
      margin-top: -8px;
      border: 2px solid transparent;
      border-top: 2px solid currentColor;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `}

  /* Icon only */
  ${props => props.iconOnly && css`
    padding: 0.75rem;
    min-width: 44px;
    min-height: 44px;
  `}

  /* Responsive */
  @media (max-width: 768px) {
    ${props => props.size === 'large' && css`
      padding: 0.875rem 1.75rem;
      font-size: 1rem;
      min-height: 48px;
    `}
  }

  /* Focus styles for accessibility */
  &:focus {
    outline: none;
    box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.3);
  }

  /* Ripple effect */
  &::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: 0;
    height: 0;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.3);
    transform: translate(-50%, -50%);
    transition: width 0.3s, height 0.3s;
  }

  &:active::before {
    width: 300px;
    height: 300px;
  }
`;

const ButtonComponent = ({ 
  children, 
  variant = 'primary', 
  size = 'medium', 
  fullWidth = false, 
  loading = false, 
  iconOnly = false,
  disabled = false,
  ...props 
}) => {
  return (
    <Button
      variant={variant}
      size={size}
      fullWidth={fullWidth}
      loading={loading}
      iconOnly={iconOnly}
      disabled={disabled || loading}
      {...props}
    >
      {children}
    </Button>
  );
};

export default ButtonComponent;
