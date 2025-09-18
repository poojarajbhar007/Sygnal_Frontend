import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RosterAddLineItemComponent } from './roster-add-line-item.component';

describe('RosterAddLineItemComponent', () => {
  let component: RosterAddLineItemComponent;
  let fixture: ComponentFixture<RosterAddLineItemComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ RosterAddLineItemComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(RosterAddLineItemComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
