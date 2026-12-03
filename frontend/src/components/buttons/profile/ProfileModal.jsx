import React from 'react';
import Dialog from '../../ui/Dialog';

const ProfileModal = ({ isOpen, onClose, children, title }) => (
  <Dialog open={isOpen} onClose={onClose} title={title} size='sm'>
    {children}
  </Dialog>
);

export default ProfileModal;
