import React, { useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';

interface DatetimeSelectorProps {
    value?: string | null;
    onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
    id?: string;
    label?: string;
}

const formatNow = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const formattedMonth = month < 10 ? `0${month}` : `${month}`;
    const formattedDay = day < 10 ? `0${day}` : `${day}`;
    return `${year}-${formattedMonth}-${formattedDay}T23:59`;
};

const DatetimeSelector = ({ value, onChange, id = 'datetime-selector', label = 'Date and time' }: DatetimeSelectorProps) => {
    const [internalValue, setInternalValue] = useState(() => value ?? formatNow());

    useEffect(() => {
        if (value === undefined || value === null || value === '') {
            setInternalValue((prev) => (prev ? prev : formatNow()));
        } else {
            setInternalValue(value);
        }
    }, [value]);

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        setInternalValue(event.target.value);
        if (onChange) {
            onChange(event);
        }
    };

    return (
        <div>
            <label htmlFor={id} className='field-label'>
                {label}
            </label>
            <input id={id} type='datetime-local' className='input' value={internalValue} onChange={handleChange} />
        </div>
    );
};

export default DatetimeSelector;
