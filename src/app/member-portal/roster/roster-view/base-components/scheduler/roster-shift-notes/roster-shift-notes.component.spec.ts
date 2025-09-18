import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RosterShiftNotesComponent } from './roster-shift-notes.component';

describe('RosterShiftNotesComponent', () => {
  let component: RosterShiftNotesComponent;
  let fixture: ComponentFixture<RosterShiftNotesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ RosterShiftNotesComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(RosterShiftNotesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
