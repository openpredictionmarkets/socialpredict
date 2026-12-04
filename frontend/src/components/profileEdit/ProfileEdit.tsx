// EmojiSelector.js
import React, { useState } from 'react';

interface ProfileEditProps {
  onSelectEmoji: (emoji: string) => void;
}

const ProfileEdit = ({ onSelectEmoji }: ProfileEditProps) => {
  const emojis = ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇'];

  const handleEmojiSelect = (emoji: string) => {
    onSelectEmoji(emoji);
  };

  return (
    <div>
      {emojis.map((emoji) => (
        <button key={emoji} onClick={() => handleEmojiSelect(emoji)}>
          {emoji}
        </button>
      ))}
    </div>
  );
};

export default ProfileEdit;
