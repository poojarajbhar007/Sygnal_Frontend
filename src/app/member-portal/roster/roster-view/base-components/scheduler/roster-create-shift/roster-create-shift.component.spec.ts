import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RosterCreateShiftComponent } from './roster-create-shift.component';

describe('RosterCreateShiftComponent', () => {
  let component: RosterCreateShiftComponent;
  let fixture: ComponentFixture<RosterCreateShiftComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ RosterCreateShiftComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(RosterCreateShiftComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
