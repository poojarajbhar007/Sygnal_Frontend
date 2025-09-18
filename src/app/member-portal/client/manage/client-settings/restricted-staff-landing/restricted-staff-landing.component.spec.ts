import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RestrictedStaffLandingComponent } from './restricted-staff-landing.component';

describe('RestrictedStaffLandingComponent', () => {
  let component: RestrictedStaffLandingComponent;
  let fixture: ComponentFixture<RestrictedStaffLandingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ RestrictedStaffLandingComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(RestrictedStaffLandingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
