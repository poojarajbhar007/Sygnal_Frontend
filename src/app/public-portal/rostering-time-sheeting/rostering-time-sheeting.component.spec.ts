import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RosteringTimeSheetingComponent } from './rostering-time-sheeting.component';

describe('RosteringTimeSheetingComponent', () => {
  let component: RosteringTimeSheetingComponent;
  let fixture: ComponentFixture<RosteringTimeSheetingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ RosteringTimeSheetingComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(RosteringTimeSheetingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
