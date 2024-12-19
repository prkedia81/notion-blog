import React from 'react';

export interface BlogCardProps {
  title: string;
  description: string;
  date: string;
}

export const BlogCard = ({ title, description, date }: BlogCardProps) => {
  return (
    <div className="bg-red-500 max-w-sm rounded overflow-hidden shadow-lg p-4">
      <div className="px-6 py-4">
        <div>This is also a text</div>
        <div className="font-bold text-5xl mb-2">{title}</div>
        <p className="text-gray-700 text-base">{description}</p>
        <p className="text-gray-500 text-sm mt-2">{date}</p>
      </div>
    </div>
  );
};
