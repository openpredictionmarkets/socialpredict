import React from 'react';
import Dialog from '../../ui/Dialog';
import type { ReactNode } from 'react';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  children?: ReactNode;
  title: ReactNode;
}

const ProfileModal = ({ isOpen, onClose, children, title }: ProfileModalProps) => (
  <Dialog open={isOpen} onClose={onClose} title={title} size='sm'>
    {children}
  </Dialog>
);

export default ProfileModal;
