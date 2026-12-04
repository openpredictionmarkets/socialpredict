import React, { Suspense, lazy, useState, useRef, useEffect } from 'react';

// The picker and its emoji data are large, so load them only when the picker opens.
const EmojiPicker = lazy(() => import('emoji-picker-react'));
import Icon from '../ui/Icon';
import { useTheme } from '../ui/ThemeProvider';
import type { ChangeEvent, KeyboardEvent, MouseEvent } from 'react';
import type { EmojiClickData, Theme } from 'emoji-picker-react';
import type { CategoryConfig } from 'emoji-picker-react/dist/config/categoryConfig';

// A real change event, or the minimal one built after an emoji is inserted.
export interface EmojiInputChange {
  target: { value: string; selectionStart?: number | null };
}

interface EmojiPickerInputProps {
  value: string;
  onChange: (event: EmojiInputChange) => void;
  placeholder?: string;
  className?: string;
  type?: string;
  maxLength?: number;
  replaceValueOnEmojiSelect?: boolean;
  id?: string;
  'aria-describedby'?: string;
}

type TextField = HTMLInputElement | HTMLTextAreaElement;

const EmojiPickerInput = ({ 
  value, 
  onChange, 
  placeholder, 
  className = '', 
  type = 'text',
  maxLength,
  replaceValueOnEmojiSelect = false,
  ...props 
}: EmojiPickerInputProps) => {
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [cursorPosition, setCursorPosition] = useState(0);
  // One ref serves whichever of input or textarea renders; both have the selection API used here.
  const inputRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const { theme } = useTheme() || {};

  // Handle clicking outside to close emoji picker
  useEffect(() => {
    const handleClickOutside = (event: globalThis.MouseEvent) => {
      if (
        pickerRef.current && 
        !pickerRef.current.contains(event.target as Node) &&
        !(event.target as HTMLElement).closest('.emoji-picker-button')
      ) {
        setShowEmojiPicker(false);
      }
    };

    if (showEmojiPicker) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showEmojiPicker]);

  // Track cursor position. selectionStart is null only for input types without a caret, which are not used here.
  const handleInputChange = (e: ChangeEvent<TextField>) => {
    setCursorPosition(e.target.selectionStart as number);
    onChange(e);
  };

  const handleInputClick = (e: MouseEvent<TextField>) => {
    setCursorPosition((e.target as TextField).selectionStart as number);
  };

  const handleInputKeyUp = (e: KeyboardEvent<TextField>) => {
    setCursorPosition((e.target as TextField).selectionStart as number);
  };

  // Handle emoji selection
  const onEmojiClick = (emojiData: EmojiClickData) => {
    const emoji = emojiData.emoji;
    const safeValue = value || '';
    const newValue = replaceValueOnEmojiSelect
      ? emoji
      : safeValue.slice(0, cursorPosition) + emoji + safeValue.slice(cursorPosition);
    const nextCursorPosition = replaceValueOnEmojiSelect
      ? emoji.length
      : cursorPosition + emoji.length;
    
    // Create synthetic event object
    const syntheticEvent = {
      target: {
        value: newValue,
        selectionStart: nextCursorPosition
      }
    };
    
    onChange(syntheticEvent);
    
    // Update cursor position and focus back to input
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.setSelectionRange(
          nextCursorPosition,
          nextCursorPosition
        );
        setCursorPosition(nextCursorPosition);
      }
    }, 10);
    
    setShowEmojiPicker(false);
  };

  const toggleEmojiPicker = () => {
    setShowEmojiPicker(!showEmojiPicker);
    if (!showEmojiPicker && inputRef.current) {
      setCursorPosition(inputRef.current.selectionStart || value.length);
    }
  };

  const inputClasses = `
    ${className}
    pr-10
  `.trim();

  return (
    <div className="relative">
      <div className="relative">
        {type === 'textarea' ? (
          <textarea
            ref={inputRef}
            value={value}
            onChange={handleInputChange}
            onClick={handleInputClick}
            onKeyUp={handleInputKeyUp}
            placeholder={placeholder}
            maxLength={maxLength}
            className={inputClasses}
            {...props}
          />
        ) : (
          <input
            ref={inputRef}
            type={type}
            value={value}
            onChange={handleInputChange}
            onClick={handleInputClick}
            onKeyUp={handleInputKeyUp}
            placeholder={placeholder}
            maxLength={maxLength}
            className={inputClasses}
            {...props}
          />
        )}
        
        <button
          type="button"
          onClick={toggleEmojiPicker}
          className="emoji-picker-button absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-sm text-fg-muted transition-colors duration-fast hover:bg-surface-3 hover:text-fg"
          title="Add emoji"
          aria-label="Add emoji"
          aria-expanded={showEmojiPicker}
        >
          <Icon name="smile" size={18} />
        </button>
      </div>

      {showEmojiPicker && (
        <div 
          ref={pickerRef}
          className="absolute right-0 z-popover mt-2 max-w-full"
          style={{ 
            maxWidth: '100vw',
            transform: 'translateX(0)'
          }}
        >
          <Suspense fallback={<div className='panel h-[400px] w-[min(320px,calc(100vw-2rem))]' aria-busy='true' />}>
          <EmojiPicker
            onEmojiClick={onEmojiClick}
            width="min(320px, calc(100vw - 2rem))"
            height={400}
            theme={(theme === 'light' ? 'light' : 'dark') as Theme}
            previewConfig={{
              showPreview: false
            }}
            searchDisabled={false}
            skinTonesDisabled={true}
            categories={[
              'smileys_people',
              'animals_nature',
              'food_drink',
              'activities',
              'travel_places',
              'objects',
              'symbols',
              'flags'
              // The picker merges category names (its UserCategoryConfig), but its props type only CategoryConfig objects.
            ] as unknown as CategoryConfig[]}
          />
          </Suspense>
        </div>
      )}
    </div>
  );
};

export default EmojiPickerInput;
