import React, { useCallback, useState } from 'react';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useContacts } from '@/hooks/useContacts';
import { searchItems } from '@/lib/searchMatch';

interface ContactSearchComboboxProps {
  value?: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
}

export const ContactSearchCombobox: React.FC<ContactSearchComboboxProps> = ({
  value,
  onValueChange,
  placeholder = "Sélectionner un contact..."
}) => {
  const [open, setOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const { contacts, loading } = useContacts();
  // Dans une fenêtre (email, tâche…), la liste s'affiche à l'intérieur de celle-ci : sinon on ne peut ni y taper ni y cliquer.
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const triggerRef = useCallback((el: HTMLButtonElement | null) => {
    setContainer(el ? (el.closest('[role="dialog"]') as HTMLElement | null) : null);
  }, []);

  const contactsList = Array.isArray(contacts) ? contacts : [];
  const selectedContact = contactsList.find(c => c.id === value);

  if (loading) {
    return (
      <Popover open={open} onOpenChange={setOpen} modal={false}>
        <PopoverTrigger asChild>
          <Button variant="outline" className="w-full justify-between" type="button">
            Chargement...
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
      </Popover>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen} modal={false}>
      <PopoverTrigger asChild>
        <Button
          ref={triggerRef}
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between text-left"
          type="button"
        >
          {selectedContact ? `${selectedContact.first_name} ${selectedContact.last_name}` : placeholder}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent container={container} className="w-[min(400px,calc(100vw-2rem))] p-0 z-[9999]" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            autoFocus
            placeholder="Rechercher un contact..."
            className="h-9"
            value={searchTerm}
            onValueChange={setSearchTerm}
          />
          <CommandList>
            <CommandEmpty>Aucun contact trouvé.</CommandEmpty>
            <CommandGroup className="max-h-64 overflow-auto">
              <CommandItem
                value=""
                onSelect={() => {
                  onValueChange("");
                  setSearchTerm('');
                  setOpen(false);
                }}
              >
                <Check
                  className={cn(
                    "mr-2 h-4 w-4",
                    !value ? "opacity-100" : "opacity-0"
                  )}
                />
                Aucun contact
              </CommandItem>
              {searchItems(contactsList, searchTerm, (c) => [c.first_name, c.last_name, c.email, c.company, c.city])
                .map((contact) => (
                <CommandItem
                  key={contact.id}
                  value={`${contact.first_name} ${contact.last_name} ${contact.email || ''}`}
                  onSelect={() => {
                    onValueChange(contact.id);
                    setSearchTerm('');
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === contact.id ? "opacity-100" : "opacity-0"
                    )}
                  />
                  <div className="flex flex-col">
                    <span>{contact.first_name} {contact.last_name}</span>
                    {contact.email && (
                      <span className="text-xs text-muted-foreground">{contact.email}</span>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};
