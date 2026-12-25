export const CONTACT = {
  gmail: 'fightloom.official@gmail.com',
  gmailCompose: (subject: string, body: string) =>
    `https://mail.google.com/mail/?view=cm&fs=1&to=fightloom.official@gmail.com&su=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`,
  mailto: (subject: string, body: string) =>
    `mailto:fightloom.official@gmail.com?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`,
  links: [
    {
      id: 'gmail',
      label: 'Gmail',
      handle: 'fightloom.official@gmail.com',
      href: 'mailto:fightloom.official@gmail.com',
      description: 'Direct email for reviews, feedback, or opening requests.',
    },
    // Replace the placeholders below with your real links if you want extras:
    {
      id: 'github',
      label: 'GitHub',
      handle: '@nitinpurohit412',
      href: 'https://github.com/nitinpurohit412',
      description: 'Report bugs or browse the project.',
    },
    {
      id: 'x',
      label: 'X / Twitter',
      handle: '@nitinpurohit_2',
      href: 'https://x.com/nitinpurohit_2',
      description: 'Quick updates and chess opening talk.',
    },
    {
      id: 'discord',
      label: 'Discord',
      handle: '@_nitin_purohit_',
      href: 'https://discord.com/users/1453997843785187390',
      description: 'Reach out via DM for feature ideas.',
    },
  ],
};