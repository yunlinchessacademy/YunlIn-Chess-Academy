-- Pause family reads and applications, leaving public pages available. Change true to false to resume.
update yca.v6_policy set locked=true;
