import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-roster-add-line-item',
  templateUrl: './roster-add-line-item.component.html',
  styleUrls: ['./roster-add-line-item.component.scss']
})
export class RosterAddLineItemComponent implements OnInit {

  public lineItemData: any[] = [
    { ratio: '1:1', itemNumber: 61565, itemDescription: 'Level 1 - Weekday Day Time', shiftType: 'Weekday Daytime Support' },
    { ratio: '1:1', itemNumber: 61565, itemDescription: 'Level 1 - Weekday Day Time', shiftType: 'Weekday Daytime Support' },
    { ratio: '1:1', itemNumber: 61565, itemDescription: 'Level 1 - Weekday Day Time', shiftType: 'Weekday Daytime Support' },
    { ratio: '1:1', itemNumber: 61565, itemDescription: 'Level 1 - Weekday Day Time', shiftType: 'Weekday Daytime Support' },
    { ratio: '1:1', itemNumber: 61565, itemDescription: 'Level 1 - Weekday Day Time', shiftType: 'Weekday Daytime Support' },
    { ratio: '1:1', itemNumber: 61565, itemDescription: 'Level 1 - Weekday Day Time', shiftType: 'Weekday Daytime Support' },
    { ratio: '1:1', itemNumber: 61565, itemDescription: 'Level 1 - Weekday Day Time', shiftType: 'Weekday Daytime Support' },
    { ratio: '1:1', itemNumber: 61565, itemDescription: 'Level 1 - Weekday Day Time', shiftType: 'Weekday Daytime Support' },
    { ratio: '1:1', itemNumber: 61565, itemDescription: 'Level 1 - Weekday Day Time', shiftType: 'Weekday Daytime Support' },
    { ratio: '1:1', itemNumber: 61565, itemDescription: 'Level 1 - Weekday Day Time', shiftType: 'Weekday Daytime Support' },
    { ratio: '1:1', itemNumber: 61565, itemDescription: 'Level 1 - Weekday Day Time', shiftType: 'Weekday Daytime Support' },
    { ratio: '1:1', itemNumber: 61565, itemDescription: 'Level 1 - Weekday Day Time', shiftType: 'Weekday Daytime Support' },
    { ratio: '1:1', itemNumber: 61565, itemDescription: 'Level 1 - Weekday Day Time', shiftType: 'Weekday Daytime Support' },
    { ratio: '1:1', itemNumber: 61565, itemDescription: 'Level 1 - Weekday Day Time', shiftType: 'Weekday Daytime Support' }
  ];
  constructor() { }

  ngOnInit(): void {
  }

}